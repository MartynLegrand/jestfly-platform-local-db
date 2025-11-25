import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { X, Trash2, Image, Info, Zap } from "lucide-react";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { NODE_CONFIG } from './FlowNode';
import { SmartInput, SmartTextarea, SmartSelect, SmartSlider, ToggleButtons, ColorPicker, DateTimePicker } from './FieldWithHelp';
import ConditionBuilder from './ConditionBuilder';
import PromptTemplates from './PromptTemplates';

// Node type configurations with friendly fields
const NODE_FIELDS = {
  // Triggers
  start: { fields: [], description: "Ponto de início do seu fluxo. Não precisa configurar nada!" },
  schedule: {
    description: "Executa automaticamente em horários definidos",
    fields: [
      { type: 'select', key: 'interval', label: 'Com que frequência?', emoji: '🔄', options: [
        { value: 'hourly', label: 'A cada hora', emoji: '⏰' },
        { value: 'daily', label: 'Todo dia', emoji: '📅' },
        { value: 'weekly', label: 'Toda semana', emoji: '📆' },
        { value: 'monthly', label: 'Todo mês', emoji: '🗓️' },
      ], help: 'Define a frequência de execução automática' },
      { type: 'time', key: 'time', label: 'Em qual horário?', emoji: '🕐', help: 'Horário em que o fluxo será executado' },
    ]
  },
  webhook_trigger: {
    description: "Recebe dados de outros sistemas automaticamente",
    fields: [
      { type: 'input', key: 'url', label: 'Endereço do Webhook', emoji: '🔗', help: 'URL única gerada para receber dados externos', readOnly: true },
    ]
  },

  // Inputs
  note: {
    description: "Adicione anotações e informações ao seu fluxo",
    fields: [
      { type: 'textarea', key: 'content', label: 'Conteúdo da Nota', emoji: '📝', rows: 8, help: 'Escreva suas anotações aqui' },
    ]
  },
  text_input: {
    description: "Coleta texto digitado pelo usuário",
    fields: [
      { type: 'input', key: 'placeholder', label: 'Texto de exemplo', emoji: '💬', placeholder: 'Ex: Digite seu nome...', help: 'Texto que aparece antes do usuário digitar' },
      { type: 'input', key: 'default_value', label: 'Valor inicial', emoji: '📋', help: 'Texto que já vem preenchido (opcional)' },
    ]
  },
  file_input: {
    description: "Permite upload de arquivos (imagens, documentos, etc)",
    fields: [
      { type: 'select', key: 'accept', label: 'Tipos de arquivo aceitos', emoji: '📁', options: [
        { value: 'image/*', label: 'Imagens (JPG, PNG, GIF)', emoji: '🖼️' },
        { value: 'audio/*', label: 'Áudio (MP3, WAV)', emoji: '🎵' },
        { value: 'video/*', label: 'Vídeo (MP4, MOV)', emoji: '🎬' },
        { value: '.pdf', label: 'Documentos PDF', emoji: '📄' },
        { value: '*', label: 'Qualquer arquivo', emoji: '📎' },
      ], help: 'Quais tipos de arquivo o usuário pode enviar' },
      { type: 'number', key: 'max_size', label: 'Tamanho máximo (MB)', emoji: '📏', placeholder: '10', help: 'Limite de tamanho do arquivo' },
    ]
  },

  // AI / LLM
  llm: {
    description: "Pede à IA para gerar textos, respostas ou conteúdos",
    fields: [
      { type: 'templates', key: 'prompt', templateType: 'llm' },
      { type: 'textarea', key: 'prompt', label: 'O que a IA deve fazer?', emoji: '🤖', rows: 6, placeholder: 'Escreva um post sobre...', help: 'Instrução clara para a IA. Quanto mais detalhada, melhor o resultado!' },
      { type: 'toggle', key: 'add_context_from_internet', label: 'Buscar na Internet?', emoji: '🌐', options: [
        { value: true, label: 'Sim', emoji: '✅' },
        { value: false, label: 'Não', emoji: '❌' },
      ], help: 'Se ativado, a IA buscará informações atualizadas na internet' },
      { type: 'slider', key: 'temperature', label: 'Criatividade', emoji: '🎨', min: 0, max: 1, step: 0.1, help: 'Baixo = respostas mais diretas e previsíveis. Alto = respostas mais criativas e variadas', tip: 'Use 0.3-0.5 para tarefas objetivas e 0.7-0.9 para textos criativos' },
      { type: 'toggle', key: 'output_format', label: 'Formato da Resposta', emoji: '📄', options: [
        { value: 'text', label: 'Texto', emoji: '📝' },
        { value: 'json', label: 'JSON', emoji: '{ }' },
      ], help: 'Texto para respostas livres, JSON para dados estruturados' },
      { type: 'textarea', key: 'json_schema', label: 'Estrutura JSON (opcional)', emoji: '🔧', rows: 4, placeholder: '{\n  "titulo": "string",\n  "resumo": "string"\n}', help: 'Se formato JSON, defina a estrutura esperada', condition: { key: 'output_format', value: 'json' } },
    ]
  },
  image_gen: {
    description: "Cria imagens usando inteligência artificial",
    fields: [
      { type: 'templates', key: 'prompt', templateType: 'image_gen' },
      { type: 'textarea', key: 'prompt', label: 'Descreva a imagem', emoji: '🎨', rows: 4, placeholder: 'Uma paisagem de montanhas ao pôr do sol...', help: 'Descreva em detalhes a imagem que você quer criar', tip: 'Inclua detalhes como estilo, cores, iluminação e composição' },
      { type: 'toggle', key: 'style', label: 'Estilo da imagem', emoji: '🖼️', options: [
        { value: 'realistic', label: 'Realista', emoji: '📷' },
        { value: 'artistic', label: 'Artístico', emoji: '🎨' },
        { value: 'anime', label: 'Anime', emoji: '✨' },
        { value: '3d', label: '3D', emoji: '🎮' },
      ], help: 'Escolha o estilo visual da imagem' },
    ]
  },
  analyzer: {
    description: "Analisa textos e extrai informações importantes",
    fields: [
      { type: 'textarea', key: 'prompt', label: 'O que analisar?', emoji: '🔍', rows: 4, placeholder: 'Analise o sentimento deste texto...', help: 'Diga à IA o que você quer extrair ou analisar' },
      { type: 'slider', key: 'temperature', label: 'Precisão', emoji: '🎯', min: 0, max: 1, step: 0.1 },
    ]
  },
  summarizer: {
    description: "Resume textos longos em versões mais curtas",
    fields: [
      { type: 'textarea', key: 'prompt', label: 'Instruções de resumo', emoji: '📝', rows: 3, placeholder: 'Resuma em 3 pontos principais...', help: 'Diga como você quer o resumo' },
      { type: 'slider', key: 'temperature', label: 'Criatividade', emoji: '🎨', min: 0, max: 1, step: 0.1 },
    ]
  },
  translator: {
    description: "Traduz textos para outros idiomas",
    fields: [
      { type: 'select', key: 'target_language', label: 'Traduzir para', emoji: '🌍', options: [
        { value: 'pt', label: 'Português', emoji: '🇧🇷' },
        { value: 'en', label: 'Inglês', emoji: '🇺🇸' },
        { value: 'es', label: 'Espanhol', emoji: '🇪🇸' },
        { value: 'fr', label: 'Francês', emoji: '🇫🇷' },
        { value: 'de', label: 'Alemão', emoji: '🇩🇪' },
        { value: 'ja', label: 'Japonês', emoji: '🇯🇵' },
      ], help: 'Idioma de destino da tradução' },
      { type: 'textarea', key: 'prompt', label: 'Instruções extras', emoji: '📝', rows: 2, placeholder: 'Manter tom formal...', help: 'Instruções adicionais para a tradução (opcional)' },
    ]
  },

  // Logic
  condition: {
    description: "Decide qual caminho seguir baseado em uma condição",
    fields: [
      { type: 'condition', key: 'condition', label: 'Criar Condição' },
    ]
  },
  loop: {
    description: "Repete ações para cada item de uma lista",
    fields: [
      { type: 'input', key: 'items_var', label: 'Lista para percorrer', emoji: '📋', placeholder: '{{lista_de_itens}}', help: 'A variável que contém a lista de itens' },
      { type: 'input', key: 'item_var', label: 'Nome de cada item', emoji: '📌', placeholder: 'item', help: 'Como você quer chamar cada item durante o loop' },
    ]
  },
  delay: {
    description: "Pausa o fluxo por um tempo determinado",
    fields: [
      { type: 'number', key: 'delay_seconds', label: 'Tempo de espera', emoji: '⏱️', placeholder: '5' },
      { type: 'toggle', key: 'delay_unit', label: 'Unidade de tempo', emoji: '🕐', options: [
        { value: 'seconds', label: 'Segundos', emoji: '⚡' },
        { value: 'minutes', label: 'Minutos', emoji: '⏰' },
        { value: 'hours', label: 'Horas', emoji: '🕐' },
      ] },
    ]
  },
  stop: { fields: [], description: "Encerra a execução do fluxo aqui" },

  // Jestfly Entities
  store_item: {
    description: "Cria ou atualiza um produto na sua loja",
    fields: [
      { type: 'textarea', key: 'description', label: 'Descrição do produto', emoji: '📝', rows: 3, help: 'Descreva o produto de forma atraente' },
      { type: 'number', key: 'price', label: 'Preço em JestCoin', emoji: '💰', placeholder: '100', help: 'Quanto custa em JestCoin' },
      { type: 'toggle', key: 'item_type', label: 'Tipo de produto', emoji: '📦', options: [
        { value: 'digital', label: 'Digital', emoji: '💾' },
        { value: 'physical', label: 'Físico', emoji: '📦' },
        { value: 'nft', label: 'NFT', emoji: '✨' },
        { value: 'ticket', label: 'Ingresso', emoji: '🎫' },
        { value: 'merch', label: 'Merch', emoji: '👕' },
      ] },
      { type: 'number', key: 'stock', label: 'Quantidade em estoque', emoji: '📊', placeholder: '-1', help: 'Use -1 para estoque ilimitado' },
    ]
  },
  airdrop: {
    description: "Distribui recompensas para seus fãs",
    fields: [
      { type: 'textarea', key: 'description', label: 'Sobre a campanha', emoji: '📝', rows: 2 },
      { type: 'toggle', key: 'reward_type', label: 'Tipo de recompensa', emoji: '🎁', options: [
        { value: 'jestcoin', label: 'JestCoin', emoji: '💰' },
        { value: 'nft', label: 'NFT', emoji: '✨' },
        { value: 'merch', label: 'Merch', emoji: '👕' },
        { value: 'access', label: 'Acesso VIP', emoji: '🎟️' },
      ] },
      { type: 'number', key: 'reward_amount', label: 'Quantidade por pessoa', emoji: '🔢', placeholder: '10' },
      { type: 'number', key: 'max_claims', label: 'Total de resgates', emoji: '👥', placeholder: '100', help: 'Quantas pessoas podem resgatar no total' },
    ]
  },
  nft: {
    description: "Cria um NFT exclusivo",
    fields: [
      { type: 'textarea', key: 'description', label: 'Descrição do NFT', emoji: '📝', rows: 3 },
      { type: 'toggle', key: 'rarity', label: 'Raridade', emoji: '💎', options: [
        { value: 'common', label: 'Comum', emoji: '⚪' },
        { value: 'uncommon', label: 'Incomum', emoji: '🟢' },
        { value: 'rare', label: 'Raro', emoji: '🔵' },
        { value: 'epic', label: 'Épico', emoji: '🟣' },
        { value: 'legendary', label: 'Lendário', emoji: '🟡' },
      ] },
      { type: 'select', key: 'token_type', label: 'Tipo de Token', emoji: '🏷️', options: [
        { value: 'artwork', label: 'Arte', emoji: '🎨' },
        { value: 'music', label: 'Música', emoji: '🎵' },
        { value: 'collectible', label: 'Colecionável', emoji: '⭐' },
        { value: 'access_pass', label: 'Passe de Acesso', emoji: '🎟️' },
        { value: 'membership', label: 'Membro VIP', emoji: '👑' },
      ] },
      { type: 'number', key: 'price', label: 'Preço', emoji: '💰', placeholder: '50' },
      { type: 'number', key: 'total_editions', label: 'Total de edições', emoji: '🔢', placeholder: '10', help: 'Quantas cópias existirão' },
    ]
  },
  community_post: {
    description: "Publica na sua comunidade",
    fields: [
      { type: 'templates', key: 'content', templateType: 'community_post' },
      { type: 'textarea', key: 'content', label: 'Conteúdo do post', emoji: '📝', rows: 4 },
      { type: 'toggle', key: 'post_type', label: 'Tipo de post', emoji: '📌', options: [
        { value: 'general', label: 'Geral', emoji: '💬' },
        { value: 'announcement', label: 'Anúncio', emoji: '📢' },
        { value: 'feedback', label: 'Feedback', emoji: '💡' },
        { value: 'question', label: 'Pergunta', emoji: '❓' },
        { value: 'showcase', label: 'Showcase', emoji: '✨' },
      ] },
    ]
  },
  event: {
    description: "Agenda um evento",
    fields: [
      { type: 'textarea', key: 'description', label: 'Sobre o evento', emoji: '📝', rows: 2 },
      { type: 'date', key: 'date', label: 'Data', emoji: '📅' },
      { type: 'time', key: 'time_slot', label: 'Horário', emoji: '🕐' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', emoji: '⏱️', placeholder: '60' },
    ]
  },
  booking: {
    description: "Gerencia agendamentos e reservas",
    fields: [
      { type: 'textarea', key: 'description', label: 'Detalhes', emoji: '📝', rows: 2 },
      { type: 'date', key: 'date', label: 'Data', emoji: '📅' },
      { type: 'time', key: 'time_slot', label: 'Horário', emoji: '🕐' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', emoji: '⏱️', placeholder: '60' },
      { type: 'toggle', key: 'booking_type', label: 'Tipo', emoji: '📌', options: [
        { value: 'consultation', label: 'Consulta', emoji: '💬' },
        { value: 'performance', label: 'Show', emoji: '🎤' },
        { value: 'collaboration', label: 'Collab', emoji: '🤝' },
        { value: 'interview', label: 'Entrevista', emoji: '🎙️' },
      ] },
    ]
  },

  // Users
  user_notify: {
    description: "Envia notificação para um usuário",
    fields: [
      { type: 'input', key: 'user_target', label: 'Para quem?', emoji: '👤', placeholder: 'email ou {{user.id}}', help: 'Email do usuário ou uma variável' },
      { type: 'textarea', key: 'message', label: 'Mensagem', emoji: '💬', rows: 3 },
      { type: 'toggle', key: 'channel', label: 'Como enviar?', emoji: '📤', options: [
        { value: 'push', label: 'Push', emoji: '🔔' },
        { value: 'email', label: 'Email', emoji: '📧' },
        { value: 'in_app', label: 'No App', emoji: '📱' },
      ] },
    ]
  },
  user_reward: {
    description: "Dá uma recompensa ao usuário",
    fields: [
      { type: 'input', key: 'user_target', label: 'Para quem?', emoji: '👤', placeholder: 'email ou {{user.id}}' },
      { type: 'toggle', key: 'reward_type', label: 'Tipo de recompensa', emoji: '🎁', options: [
        { value: 'jestcoin', label: 'JestCoin', emoji: '💰' },
        { value: 'badge', label: 'Emblema', emoji: '🏅' },
        { value: 'nft', label: 'NFT', emoji: '✨' },
      ] },
      { type: 'number', key: 'reward_amount', label: 'Quantidade', emoji: '🔢', placeholder: '10' },
    ]
  },

  // Email
  email: {
    description: "Envia um email",
    fields: [
      { type: 'templates', key: 'body', templateType: 'email' },
      { type: 'input', key: 'to', label: 'Para', emoji: '📧', placeholder: 'email@exemplo.com ou {{user.email}}' },
      { type: 'input', key: 'subject', label: 'Assunto', emoji: '📌' },
      { type: 'textarea', key: 'body', label: 'Mensagem', emoji: '📝', rows: 6 },
    ]
  },

  // Google Calendar
  google_calendar: {
    description: "Integra com Google Agenda",
    fields: [
      { type: 'toggle', key: 'calendar_action', label: 'O que fazer?', emoji: '📅', options: [
        { value: 'create', label: 'Criar Evento', emoji: '➕' },
        { value: 'list', label: 'Listar', emoji: '📋' },
        { value: 'update', label: 'Atualizar', emoji: '✏️' },
        { value: 'delete', label: 'Excluir', emoji: '🗑️' },
      ] },
      { type: 'input', key: 'event_title', label: 'Título do evento', emoji: '📌' },
      { type: 'datetime', key: 'event_datetime', label: 'Data e hora', emoji: '🕐' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', emoji: '⏱️', placeholder: '60' },
    ]
  },

  // Admin
  admin_theme: {
    description: "Altera as cores e tema do app",
    fields: [
      { type: 'color', key: 'accent_color', label: 'Cor principal', emoji: '🎨' },
      { type: 'toggle', key: 'theme_mode', label: 'Modo', emoji: '🌓', options: [
        { value: 'dark', label: 'Escuro', emoji: '🌙' },
        { value: 'light', label: 'Claro', emoji: '☀️' },
      ] },
    ]
  },
  admin_broadcast: {
    description: "Envia mensagem para muitos usuários",
    fields: [
      { type: 'textarea', key: 'message', label: 'Mensagem', emoji: '📣', rows: 4 },
      { type: 'toggle', key: 'audience', label: 'Quem recebe?', emoji: '👥', options: [
        { value: 'all', label: 'Todos', emoji: '🌍' },
        { value: 'fans', label: 'Fãs', emoji: '❤️' },
        { value: 'artists', label: 'Artistas', emoji: '🎤' },
        { value: 'staff', label: 'Equipe', emoji: '👔' },
      ] },
    ]
  },

  // Utilities
  code: {
    description: "Executa código personalizado (avançado)",
    fields: [
      { type: 'textarea', key: 'code', label: 'Código JavaScript', emoji: '💻', rows: 10, placeholder: '// Seu código aqui\nreturn input;', help: 'Para usuários avançados. Acesse dados com a variável "input"' },
    ]
  },
  transform: {
    description: "Transforma e formata dados",
    fields: [
      { type: 'textarea', key: 'transform', label: 'Transformação', emoji: '🔄', rows: 4, placeholder: '{ nome: input.title, valor: input.price * 2 }', help: 'Defina como os dados devem ser reformatados' },
    ]
  },
  log: {
    description: "Registra informações para debug",
    fields: [
      { type: 'input', key: 'message', label: 'Mensagem para registrar', emoji: '📋', placeholder: '{{input}}' },
    ]
  },
};

export default function FriendlyNodeEditor({ node, onUpdate, onDelete, onClose }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_CONFIG[node.type] || {};
  const Icon = config?.icon;
  const nodeFields = NODE_FIELDS[node.type] || { fields: [], description: "Configure este nó" };

  const handleChange = (key, value) => {
    const newData = { ...data, [key]: value };
    setData(newData);
    onUpdate(node.id, { data: newData });
  };

  const renderField = (field) => {
    switch (field.type) {
      case 'input':
        return (
          <SmartInput
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            tip={field.tip}
            value={data[field.key]}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            readOnly={field.readOnly}
          />
        );
      case 'number':
        return (
          <SmartInput
            key={field.key}
            type="number"
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(e) => handleChange(field.key, Number(e.target.value))}
            placeholder={field.placeholder}
            showVariablePicker={false}
          />
        );
      case 'textarea':
        // Check condition if exists
        if (field.condition) {
          if (data[field.condition.key] !== field.condition.value) return null;
        }
        return (
          <SmartTextarea
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            tip={field.tip}
            value={data[field.key]}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            rows={field.rows || 4}
          />
        );
      case 'select':
        return (
          <SmartSelect
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
            options={field.options}
          />
        );
      case 'toggle':
        return (
          <ToggleButtons
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
            options={field.options}
            columns={field.columns || 2}
          />
        );
      case 'slider':
        return (
          <SmartSlider
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            tip={field.tip}
            value={data[field.key] ?? 0.7}
            onChange={(v) => handleChange(field.key, v)}
            min={field.min}
            max={field.max}
            step={field.step}
          />
        );
      case 'condition':
        return (
          <ConditionBuilder
            key={field.key}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'templates':
        return (
          <PromptTemplates
            key={`template-${field.key}`}
            type={field.templateType}
            currentValue={data[field.key]}
            onSelect={(v) => handleChange(field.key, v)}
          />
        );
      case 'color':
        return (
          <ColorPicker
            key={field.key}
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'date':
        return (
          <DateTimePicker
            key={field.key}
            type="date"
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'time':
        return (
          <DateTimePicker
            key={field.key}
            type="time"
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'datetime':
        return (
          <DateTimePicker
            key={field.key}
            type="datetime-local"
            label={field.label}
            emoji={field.emoji}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <motion.div 
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      className="w-80 bg-gray-900 border-l border-gray-800 h-full flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gradient-to-r from-gray-800/50 to-gray-900 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="p-2.5 rounded-xl bg-primary/20 border border-primary/30">
                <Icon className="w-5 h-5 text-primary" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <Input 
                value={data.title || config?.label || 'Nó'} 
                onChange={(e) => handleChange('title', e.target.value)} 
                className="bg-transparent border-none p-0 h-auto text-lg font-semibold text-white focus:ring-0" 
              />
              <p className="text-xs text-gray-500">{config?.label}</p>
            </div>
          </div>
          <JButton variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </JButton>
        </div>

        {/* Description */}
        {nodeFields.description && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-300">{nodeFields.description}</p>
          </div>
        )}
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {/* Image URL - always available */}
        <SmartInput
          label="Imagem do Nó"
          emoji="🖼️"
          help="Adicione uma imagem para identificar visualmente este nó"
          value={data.image_url}
          onChange={(e) => handleChange('image_url', e.target.value)}
          placeholder="https://..."
          showVariablePicker={false}
        />
        {data.image_url && (
          <img src={data.image_url} alt="" className="w-full h-24 object-cover rounded-lg" />
        )}

        {/* Node-specific fields */}
        {nodeFields.fields.map(renderField)}

        {/* Empty state */}
        {nodeFields.fields.length === 0 && (
          <div className="text-center py-8">
            <Zap className="w-10 h-10 text-gray-700 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Este nó não precisa de configuração!</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-800 bg-gray-900/50 flex-shrink-0">
        <JButton 
          variant="danger" 
          size="sm" 
          className="w-full" 
          onClick={() => onDelete(node.id)}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Excluir Nó
        </JButton>
      </div>
    </motion.div>
  );
}