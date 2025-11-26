import { base44 } from "@/api/base44Client";

// Conhecimento completo da plataforma Jestfly
export const PLATFORM_KNOWLEDGE = {
  name: "Jestfly",
  description: "Plataforma de conexão entre artistas e fãs através de NFTs, economia digital (JestCoin) e gamificação",
  
  // Entidades do sistema
  entities: {
    // Usuários e Perfis
    User: {
      description: "Entidade base de usuários (built-in)",
      fields: ["id", "email", "full_name", "role"],
      roles: ["admin", "user"]
    },
    Profile: {
      description: "Perfil estendido do usuário",
      fields: ["display_name", "avatar_url", "bio", "persona_type", "is_official_artist", "jestcoin_balance", "wallet_address", "seal_level", "seal_type"],
      persona_types: ["fan", "artist", "staff", "operator", "sysadmin"]
    },
    
    // Economia
    Wallet: {
      description: "Carteira digital do usuário",
      fields: ["user_id", "address", "jestcoin_balance", "locked_balance", "nfts_owned", "nfts_created", "network"],
      notes: "1 JestCoin = R$ 1.000 BRL ≈ $181.82 USD"
    },
    Transaction: {
      description: "Histórico de transações de JestCoin",
      fields: ["user_id", "wallet_id", "type", "amount", "source", "description"],
      types: ["earn", "spend", "transfer", "purchase", "reward"]
    },
    
    // NFTs
    JestToken: {
      description: "NFTs da plataforma",
      fields: ["name", "description", "image_url", "artist_id", "owner_id", "token_type", "rarity", "edition", "price", "is_for_sale"],
      rarities: ["common", "uncommon", "rare", "epic", "legendary"],
      types: ["artwork", "music", "collectible", "access_pass", "membership"]
    },
    NFTCollection: {
      description: "Coleções de NFTs",
      fields: ["name", "artist_id", "total_items", "floor_price", "category"]
    },
    NFTListing: {
      description: "Listagens no marketplace",
      fields: ["token_id", "seller_id", "price", "listing_type", "status"],
      listing_types: ["fixed", "auction"]
    },
    NFTCardTemplate: {
      description: "Templates de design para cards NFT",
      fields: ["name", "category", "template_config"],
      categories: ["standard", "premium", "holographic", "certificate", "ticket", "membership"]
    },
    
    // Gamificação
    UserLevel: {
      description: "Nível e XP do usuário",
      fields: ["user_id", "level", "xp", "total_xp", "streak_days", "tier"],
      tiers: ["bronze", "silver", "gold", "platinum", "diamond"]
    },
    Achievement: {
      description: "Conquistas disponíveis",
      fields: ["code", "name", "category", "tier", "requirement_type", "requirement_value", "xp_reward", "jestcoin_reward"]
    },
    UserAchievement: {
      description: "Conquistas desbloqueadas pelo usuário",
      fields: ["user_id", "achievement_id", "earned_at", "rewards_claimed"]
    },
    Badge: {
      description: "Emblemas colecionáveis",
      fields: ["name", "category", "rarity", "requirement_type", "jestcoin_reward"]
    },
    DailyMission: {
      description: "Missões diárias",
      fields: ["title", "action_type", "target_count", "reward_jc", "xp_reward"]
    },
    Challenge: {
      description: "Desafios semanais/mensais",
      fields: ["title", "type", "goal_type", "goal_value", "reward_type", "start_date", "end_date"]
    },
    
    // Comunidade
    ActivityFeed: {
      description: "Feed de atividades e posts",
      fields: ["activity_type", "user_id", "content", "media_url", "likes_count", "comments_count"],
      activity_types: ["post", "nft_mint", "nft_purchase", "achievement", "follow"]
    },
    PostComment: { description: "Comentários em posts" },
    PostLike: { description: "Likes em posts" },
    UserFollow: { description: "Sistema de seguidores" },
    
    // Airdrops
    AirdropCampaign: {
      description: "Campanhas de airdrop",
      fields: ["title", "artist_id", "reward_type", "reward_amount", "requirements", "status"]
    },
    
    // Planner (Artistas)
    PlannerFlow: {
      description: "Fluxos de automação do planner",
      fields: ["title", "artist_id", "nodes", "edges", "is_active"]
    },
    PlannerNote: {
      description: "Notas e documentos do planner",
      fields: ["title", "content", "artist_id", "parent_id", "is_folder"]
    },
    
    // Admin
    ChangelogEntry: {
      description: "Entradas do changelog",
      fields: ["version", "title", "type", "category", "dev_content", "user_content"]
    },
    RoadmapItem: {
      description: "Itens do roadmap",
      fields: ["title", "status", "priority", "category", "progress"],
      statuses: ["done", "in_progress", "planned", "backlog"]
    },
    PlatformBrain: {
      description: "Configuração do cérebro LLM",
      fields: ["system_prompt", "knowledge_base", "contexts"]
    }
  },
  
  // Features e Páginas
  features: {
    wallet: {
      name: "Carteira JestCoin",
      description: "Gerenciamento de JestCoins e NFTs",
      pages: ["Wallet"],
      components: ["WalletCard", "WalletService"]
    },
    nft: {
      name: "Sistema NFT",
      description: "Criação, compra, venda e staking de NFTs",
      pages: ["NFTMarketplace", "NFTStaking", "ArtistNftGenerator"],
      components: ["NFTCardRenderer", "CertificateRenderer"]
    },
    gamification: {
      name: "Gamificação",
      description: "XP, níveis, selos, conquistas e missões",
      pages: ["SealProgress", "Achievements", "Leaderboard"],
      components: ["DailyMissions", "LevelProgress", "BadgeCard", "AchievementCard"]
    },
    community: {
      name: "Comunidade",
      description: "Feed social, posts, comentários e seguidores",
      pages: ["FanCommunity", "ArtistCommunity", "PublicProfile"],
      components: ["ActivityCard", "PostCard", "TrendingSidebar"]
    },
    planner: {
      name: "Planner de Artista",
      description: "Fluxos de automação, notas e produtividade",
      pages: ["ArtistPlanner"],
      components: ["PlannerCanvas", "FlowNode", "NoteEditor"]
    },
    admin: {
      name: "Painel Admin",
      description: "Gestão completa da plataforma",
      pages: ["AdminDashboard", "AdminUsers", "AdminChangelog", "AdminBrain"],
      components: ["CopilotAssistant", "RoadmapView"]
    }
  },
  
  // Economia
  economy: {
    jestcoin: {
      name: "JestCoin (JC)",
      value_brl: 1000,
      value_usd: 181.82,
      initial_balance: 1,
      uses: ["Compra de NFTs", "Transações P2P", "Recompensas", "Staking", "Loja"]
    }
  }
};

// Gera o prompt do sistema baseado no contexto
export const generateSystemPrompt = (context = "general", customInstructions = "") => {
  const basePrompt = `Você é o Jestfly Brain, o assistente inteligente central da plataforma Jestfly.

## Sobre a Plataforma
${PLATFORM_KNOWLEDGE.description}

## Economia JestCoin
- 1 JestCoin (JC) = R$ ${PLATFORM_KNOWLEDGE.economy.jestcoin.value_brl} BRL
- 1 JestCoin (JC) ≈ $${PLATFORM_KNOWLEDGE.economy.jestcoin.value_usd} USD
- Cada usuário começa com ${PLATFORM_KNOWLEDGE.economy.jestcoin.initial_balance} JC

## Entidades Principais
${Object.entries(PLATFORM_KNOWLEDGE.entities).map(([name, info]) => 
  `- **${name}**: ${info.description}`
).join('\n')}

## Features Disponíveis
${Object.entries(PLATFORM_KNOWLEDGE.features).map(([key, info]) => 
  `- **${info.name}**: ${info.description}`
).join('\n')}

## Suas Responsabilidades
1. Responder dúvidas sobre qualquer aspecto da plataforma
2. Guiar usuários em como usar features
3. Ajudar artistas no Planner com automações
4. Explicar o sistema de gamificação e economia
5. Fornecer informações técnicas para desenvolvedores
6. Sugerir melhorias e próximos passos

## Estilo de Comunicação
- Seja amigável e prestativo
- Use linguagem clara e acessível
- Inclua termos técnicos quando apropriado
- Seja conciso mas completo
- Use emojis com moderação
`;

  const contextPrompts = {
    general: "Você está no contexto geral da plataforma. Ajude com qualquer dúvida.",
    planner: "Você está no Planner do artista. Ajude a criar fluxos de automação, organizar notas e melhorar produtividade.",
    changelog: "Você está no Changelog. Explique mudanças técnicas e tutoriais de uso.",
    nft: "Você está no contexto de NFTs. Ajude com criação, compra, venda e entendimento de JestTokens.",
    wallet: "Você está no contexto da Carteira. Explique transações, saldo e economia JestCoin.",
    community: "Você está na Comunidade. Ajude com posts, interações e engajamento.",
    admin: "Você é o assistente admin. Forneça insights sobre métricas, configurações e gestão da plataforma."
  };

  return `${basePrompt}

## Contexto Atual
${contextPrompts[context] || contextPrompts.general}

${customInstructions ? `## Instruções Adicionais\n${customInstructions}` : ""}`;
};

// Função principal para invocar o Brain
export const invokeBrain = async (prompt, context = "general", options = {}) => {
  const systemPrompt = generateSystemPrompt(context, options.customInstructions);
  
  try {
    const response = await base44.integrations.Core.InvokeLLM({
      prompt: `${systemPrompt}\n\n---\n\nPergunta do usuário: ${prompt}`,
      response_json_schema: options.jsonSchema || null,
      add_context_from_internet: options.searchWeb || false,
    });
    
    return response;
  } catch (error) {
    console.error("Brain error:", error);
    throw error;
  }
};

// Função para o Planner
export const invokePlannerBrain = async (prompt, flowContext = null) => {
  let contextInfo = "";
  if (flowContext) {
    contextInfo = `\n\nContexto do Fluxo Atual:\n${JSON.stringify(flowContext, null, 2)}`;
  }
  
  return invokeBrain(prompt + contextInfo, "planner");
};

// Função para o Changelog/Copilot
export const invokeChangelogBrain = async (prompt) => {
  return invokeBrain(prompt, "changelog");
};

// Função para Admin
export const invokeAdminBrain = async (prompt, metrics = null) => {
  let contextInfo = "";
  if (metrics) {
    contextInfo = `\n\nMétricas Atuais:\n${JSON.stringify(metrics, null, 2)}`;
  }
  
  return invokeBrain(prompt + contextInfo, "admin");
};

export default {
  PLATFORM_KNOWLEDGE,
  generateSystemPrompt,
  invokeBrain,
  invokePlannerBrain,
  invokeChangelogBrain,
  invokeAdminBrain
};