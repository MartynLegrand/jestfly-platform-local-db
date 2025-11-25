import React from 'react';
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Mail, Bell, Timer, Code, Webhook, Brain, Wand2, Filter, Users,
  Settings, BarChart3, Palette, Globe, Ticket, Coins, Trophy, Radio,
  FileUp, Repeat, GitBranch, PlayCircle, PauseCircle, Clock, Type, Layers
} from "lucide-react";

// Detailed tooltips for each node type
const NODE_TOOLTIPS = {
  // Triggers
  start: {
    title: "▶️ Início",
    description: "Marca onde seu fluxo começa",
    tip: "Todo fluxo precisa de um ponto de início!"
  },
  schedule: {
    title: "⏰ Agendamento",
    description: "Executa automaticamente em horários definidos",
    tip: "Ideal para tarefas recorrentes como relatórios diários ou lembretes semanais"
  },
  webhook_trigger: {
    title: "🔗 Webhook",
    description: "Recebe dados de outros sistemas automaticamente",
    tip: "Use para integrar com formulários externos, Zapier, ou outros apps"
  },
  event_trigger: {
    title: "📡 Evento",
    description: "Dispara quando algo acontece no sistema",
    tip: "Ex: quando um novo usuário se cadastra ou uma compra é feita"
  },

  // Inputs
  note: {
    title: "📝 Nota",
    description: "Adicione anotações e documentação ao seu fluxo",
    tip: "Ótimo para explicar partes complexas do fluxo"
  },
  text_input: {
    title: "💬 Entrada de Texto",
    description: "Coleta texto digitado pelo usuário",
    tip: "Use para formulários, pesquisas ou coleta de informações"
  },
  file_input: {
    title: "📁 Upload de Arquivo",
    description: "Permite enviar imagens, documentos e outros arquivos",
    tip: "Defina quais tipos de arquivo são aceitos para evitar erros"
  },
  form: {
    title: "📋 Formulário",
    description: "Cria formulários com múltiplos campos",
    tip: "Ideal para coleta de dados estruturados"
  },

  // AI / LLM
  llm: {
    title: "🤖 IA - Gerador de Texto",
    description: "Pede à IA para criar textos, respostas ou conteúdos",
    tip: "Quanto mais detalhado o prompt, melhor o resultado! Use modelos prontos para começar"
  },
  image_gen: {
    title: "🎨 IA - Gerador de Imagem",
    description: "Cria imagens a partir de descrições em texto",
    tip: "Descreva em detalhes: estilo, cores, iluminação, composição"
  },
  analyzer: {
    title: "🔍 IA - Analisador",
    description: "Analisa textos e extrai informações importantes",
    tip: "Use para análise de sentimento, extração de dados, classificação"
  },
  summarizer: {
    title: "📑 IA - Resumidor",
    description: "Resume textos longos em versões mais curtas",
    tip: "Especifique o tamanho ou formato do resumo desejado"
  },
  translator: {
    title: "🌍 IA - Tradutor",
    description: "Traduz textos para outros idiomas",
    tip: "Mantém o contexto e tom original na tradução"
  },

  // Logic
  condition: {
    title: "🔀 Condição (Se/Então)",
    description: "Decide qual caminho seguir baseado em uma regra",
    tip: "Saída verde = condição verdadeira, Saída vermelha = condição falsa"
  },
  switch: {
    title: "🔀 Switch (Múltiplas opções)",
    description: "Cria vários caminhos diferentes baseados em um valor",
    tip: "Use quando tiver mais de 2 opções possíveis"
  },
  loop: {
    title: "🔁 Loop (Repetir)",
    description: "Repete ações para cada item de uma lista",
    tip: "Ex: enviar email para cada usuário de uma lista"
  },
  merge: {
    title: "🔗 Juntar",
    description: "Combina resultados de caminhos diferentes",
    tip: "Use após condições para reunir os fluxos"
  },
  delay: {
    title: "⏱️ Esperar",
    description: "Pausa o fluxo por um tempo determinado",
    tip: "Útil para não sobrecarregar APIs ou dar tempo para processos"
  },
  stop: {
    title: "⏹️ Parar",
    description: "Encerra a execução do fluxo",
    tip: "Use quando quiser terminar o fluxo antes do final"
  },

  // Jestfly Entities
  store_item: {
    title: "🛍️ Produto da Loja",
    description: "Cria ou atualiza produtos na sua loja Jestfly",
    tip: "Configure preço, tipo e estoque automaticamente"
  },
  airdrop: {
    title: "🎁 Airdrop",
    description: "Distribui recompensas para seus fãs",
    tip: "Defina quantidade por pessoa e total de resgates"
  },
  nft: {
    title: "✨ NFT / Token",
    description: "Cria NFTs exclusivos e colecionáveis",
    tip: "Configure raridade, tipo e número de edições"
  },
  community_post: {
    title: "📢 Post na Comunidade",
    description: "Publica automaticamente na sua comunidade",
    tip: "Use modelos prontos para diferentes tipos de posts"
  },
  event: {
    title: "📅 Evento",
    description: "Cria e agenda eventos",
    tip: "Defina data, hora e duração"
  },
  booking: {
    title: "🎫 Agendamento",
    description: "Gerencia reservas e agendamentos",
    tip: "Ideal para consultas, shows e colaborações"
  },
  transaction: {
    title: "💰 Transação",
    description: "Registra movimentações de JestCoin",
    tip: "Automatize pagamentos e recompensas"
  },

  // Users
  user_get: {
    title: "👤 Buscar Usuário",
    description: "Obtém informações de um usuário específico",
    tip: "Use para personalizar ações com dados do usuário"
  },
  user_update: {
    title: "👤 Atualizar Usuário",
    description: "Modifica dados do perfil de um usuário",
    tip: "Atualize pontos, nível, preferências, etc"
  },
  user_notify: {
    title: "🔔 Notificar Usuário",
    description: "Envia notificação push, email ou in-app",
    tip: "Escolha o canal mais adequado para cada situação"
  },
  user_reward: {
    title: "🏆 Recompensar Usuário",
    description: "Dá JestCoin, emblemas ou NFTs",
    tip: "Automatize recompensas por ações específicas"
  },
  user_check: {
    title: "🛡️ Verificar Usuário",
    description: "Verifica permissões ou status do usuário",
    tip: "Use para controle de acesso e validações"
  },

  // Admin
  admin_config: {
    title: "⚙️ Configuração",
    description: "Altera configurações da plataforma",
    tip: "Cuidado: afeta toda a plataforma!"
  },
  admin_nav: {
    title: "📍 Navegação",
    description: "Modifica o menu de navegação",
    tip: "Adicione ou remova itens do menu"
  },
  admin_theme: {
    title: "🎨 Tema",
    description: "Muda cores e estilo visual",
    tip: "Personalize a identidade visual do app"
  },
  admin_module: {
    title: "📦 Módulos",
    description: "Ativa ou desativa recursos",
    tip: "Controle quais funcionalidades estão disponíveis"
  },
  admin_analytics: {
    title: "📊 Análises",
    description: "Obtém dados e estatísticas",
    tip: "Use para relatórios e insights"
  },
  admin_broadcast: {
    title: "📣 Transmissão",
    description: "Envia mensagem para muitos usuários",
    tip: "Escolha o público-alvo: todos, fãs, artistas, etc"
  },

  // Integrations
  email: {
    title: "📧 Email",
    description: "Envia emails automaticamente",
    tip: "Use modelos prontos para boas-vindas, lembretes, etc"
  },
  notification: {
    title: "🔔 Push Notify",
    description: "Envia notificações instantâneas",
    tip: "Notificações aparecem no celular do usuário"
  },
  webhook: {
    title: "🌐 Webhook (Enviar)",
    description: "Envia dados para outros sistemas",
    tip: "Integre com APIs externas e serviços"
  },
  google_calendar: {
    title: "📅 Google Agenda",
    description: "Integra com Google Calendar",
    tip: "Crie, liste, atualize ou exclua eventos"
  },
  social_share: {
    title: "📱 Compartilhar",
    description: "Compartilha em redes sociais",
    tip: "Automatize posts em múltiplas plataformas"
  },

  // Utilities
  code: {
    title: "💻 Código",
    description: "Executa JavaScript personalizado",
    tip: "Para usuários avançados. Acesse dados com 'input'"
  },
  transform: {
    title: "🔄 Transformar",
    description: "Modifica e formata dados",
    tip: "Reorganize dados entre nós"
  },
  validate: {
    title: "✅ Validar",
    description: "Verifica se dados estão corretos",
    tip: "Evite erros validando antes de processar"
  },
  log: {
    title: "📋 Log",
    description: "Registra informações para debug",
    tip: "Útil para encontrar problemas no fluxo"
  },
  error: {
    title: "❌ Erro",
    description: "Interrompe o fluxo com erro",
    tip: "Use para parar execução em caso de problemas"
  },
};

export function getNodeTooltip(nodeType) {
  return NODE_TOOLTIPS[nodeType] || {
    title: "Nó",
    description: "Configure este nó",
    tip: ""
  };
}

export default NODE_TOOLTIPS;