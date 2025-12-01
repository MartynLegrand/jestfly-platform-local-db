import React, { useState, useEffect, useRef } from 'react';
import { motion } from "framer-motion";
import { X, Trash2, Image, Info, Zap, Upload, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { NODE_CONFIG } from './FlowNode';
import { SmartInput, SmartTextarea, SmartSelect, SmartSlider, ToggleButtons, ColorPicker, DateTimePicker } from './FieldWithHelp';
import ConditionBuilder from './ConditionBuilder';
import PromptTemplates from './PromptTemplates';
import { validateNode } from './NodeValidation';
import HelpBanner, { getNodeHelp } from '@/components/ui/HelpBanner';

// File Upload Component for nodes
const NodeFileUpload = ({ label, value, onChange, accept = "image/*", help }) => {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onChange(file_url);
      
      // Also save to MediaFile for library
      const fileType = file.type.startsWith('image/') ? 'image' :
                       file.type.startsWith('video/') ? 'video' :
                       file.type.startsWith('audio/') ? 'audio' : 'document';
      
      await base44.entities.MediaFile.create({
        name: file.name,
        type: fileType,
        url: file_url,
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        size_bytes: file.size,
        mime_type: file.type,
        folder: 'planner',
        tags: ['planner', 'auto-upload']
      });
      
      toast.success('Arquivo enviado!');
    } catch (err) {
      toast.error('Erro no upload: ' + err.message);
    }
    setUploading(false);
    e.target.value = '';
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
        <Upload className="w-4 h-4" />
        {label}
      </label>
      
      <div className="flex gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleUpload}
          className="hidden"
        />
        <Input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="URL ou faça upload..."
          className="flex-1 bg-gray-800 border-gray-700 text-white"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="px-3 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/30 rounded-lg transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 text-primary animate-spin" />
          ) : (
            <Upload className="w-4 h-4 text-primary" />
          )}
        </button>
      </div>
      
      {value && (
        <div className="relative">
          {accept.includes('image') ? (
            <img src={value} alt="" className="w-full h-24 object-cover rounded-lg" />
          ) : accept.includes('audio') ? (
            <audio src={value} controls className="w-full h-10" />
          ) : accept.includes('video') ? (
            <video src={value} controls className="w-full h-32 rounded-lg" />
          ) : (
            <div className="p-3 bg-gray-800 rounded-lg text-xs text-gray-400 truncate">
              📄 {value.split('/').pop()}
            </div>
          )}
        </div>
      )}
      
      {help && <p className="text-xs text-gray-500">{help}</p>}
    </div>
  );
};

// Node type configurations with friendly fields - NO EMOJIS
const NODE_FIELDS = {
  // Triggers
  start: { fields: [], description: "Ponto de início do seu fluxo. Não precisa configurar nada!" },
  schedule: {
    description: "Executa automaticamente em horários definidos",
    fields: [
      { type: 'select', key: 'interval', label: 'Frequência', options: [
        { value: 'hourly', label: 'A cada hora' },
        { value: 'daily', label: 'Todo dia' },
        { value: 'weekly', label: 'Toda semana' },
        { value: 'monthly', label: 'Todo mês' },
      ], help: 'Define a frequência de execução automática' },
      { type: 'time', key: 'time', label: 'Horário', help: 'Horário em que o fluxo será executado' },
    ]
  },
  webhook_trigger: {
    description: "Recebe dados de outros sistemas automaticamente",
    fields: [
      { type: 'input', key: 'url', label: 'Endereço do Webhook', help: 'URL única gerada para receber dados externos', readOnly: true },
    ]
  },

  // Inputs
  note: {
    description: "Adicione anotações e informações ao seu fluxo",
    fields: [
      { type: 'textarea', key: 'content', label: 'Conteúdo da Nota', rows: 8, help: 'Escreva suas anotações aqui' },
    ]
  },
  text_input: {
    description: "Coleta texto digitado pelo usuário",
    fields: [
      { type: 'input', key: 'placeholder', label: 'Texto de exemplo', placeholder: 'Ex: Digite seu nome...', help: 'Texto que aparece antes do usuário digitar' },
      { type: 'input', key: 'default_value', label: 'Valor inicial', help: 'Texto que já vem preenchido (opcional)' },
    ]
  },
  file_input: {
    description: "Permite upload de arquivos (imagens, documentos, etc)",
    fields: [
      { type: 'file', key: 'default_file', label: 'Arquivo padrão', accept: '*/*', help: 'Arquivo pré-carregado (opcional)' },
      { type: 'select', key: 'accept', label: 'Tipos de arquivo aceitos', options: [
        { value: 'image/*', label: 'Imagens (JPG, PNG, GIF)' },
        { value: 'audio/*', label: 'Áudio (MP3, WAV)' },
        { value: 'video/*', label: 'Vídeo (MP4, MOV)' },
        { value: '.pdf', label: 'Documentos PDF' },
        { value: '*', label: 'Qualquer arquivo' },
      ], help: 'Quais tipos de arquivo o usuário pode enviar' },
      { type: 'number', key: 'max_size', label: 'Tamanho máximo (MB)', placeholder: '10', help: 'Limite de tamanho do arquivo' },
    ]
  },

  // AI / LLM
  llm: {
    description: "Pede à IA para gerar textos, respostas ou conteúdos",
    fields: [
      { type: 'templates', key: 'prompt', templateType: 'llm' },
      { type: 'textarea', key: 'prompt', label: 'O que a IA deve fazer?', rows: 6, placeholder: 'Escreva um post sobre...', help: 'Instrução clara para a IA. Quanto mais detalhada, melhor o resultado!' },
      { type: 'toggle', key: 'add_context_from_internet', label: 'Buscar na Internet?', options: [
        { value: true, label: 'Sim' },
        { value: false, label: 'Não' },
      ], help: 'Se ativado, a IA buscará informações atualizadas na internet' },
      { type: 'slider', key: 'temperature', label: 'Criatividade', min: 0, max: 1, step: 0.1, help: 'Baixo = respostas mais diretas. Alto = respostas mais criativas', tip: 'Use 0.3-0.5 para tarefas objetivas e 0.7-0.9 para textos criativos' },
      { type: 'toggle', key: 'output_format', label: 'Formato da Resposta', options: [
        { value: 'text', label: 'Texto' },
        { value: 'json', label: 'JSON' },
      ], help: 'Texto para respostas livres, JSON para dados estruturados' },
      { type: 'textarea', key: 'json_schema', label: 'Estrutura JSON (opcional)', rows: 4, placeholder: '{\n  "titulo": "string",\n  "resumo": "string"\n}', help: 'Se formato JSON, defina a estrutura esperada', condition: { key: 'output_format', value: 'json' } },
    ]
  },
  image_gen: {
    description: "Cria imagens usando inteligência artificial",
    fields: [
      { type: 'file', key: 'reference_image', label: 'Imagem de referência', accept: 'image/*', help: 'Upload de uma imagem como inspiração (opcional)' },
      { type: 'templates', key: 'prompt', templateType: 'image_gen' },
      { type: 'textarea', key: 'prompt', label: 'Descreva a imagem', rows: 4, placeholder: 'Uma paisagem de montanhas ao pôr do sol...', help: 'Descreva em detalhes a imagem que você quer criar', tip: 'Inclua detalhes como estilo, cores, iluminação e composição' },
      { type: 'toggle', key: 'style', label: 'Estilo da imagem', options: [
        { value: 'realistic', label: 'Realista' },
        { value: 'artistic', label: 'Artístico' },
        { value: 'anime', label: 'Anime' },
        { value: '3d', label: '3D' },
      ], help: 'Escolha o estilo visual da imagem' },
    ]
  },
  analyzer: {
    description: "Analisa textos e extrai informações importantes",
    fields: [
      { type: 'textarea', key: 'prompt', label: 'O que analisar?', rows: 4, placeholder: 'Analise o sentimento deste texto...', help: 'Diga à IA o que você quer extrair ou analisar' },
      { type: 'slider', key: 'temperature', label: 'Precisão', min: 0, max: 1, step: 0.1 },
    ]
  },
  summarizer: {
    description: "Resume textos longos em versões mais curtas",
    fields: [
      { type: 'textarea', key: 'prompt', label: 'Instruções de resumo', rows: 3, placeholder: 'Resuma em 3 pontos principais...', help: 'Diga como você quer o resumo' },
      { type: 'slider', key: 'temperature', label: 'Criatividade', min: 0, max: 1, step: 0.1 },
    ]
  },
  translator: {
    description: "Traduz textos para outros idiomas",
    fields: [
      { type: 'select', key: 'target_language', label: 'Traduzir para', options: [
        { value: 'pt', label: 'Português' },
        { value: 'en', label: 'Inglês' },
        { value: 'es', label: 'Espanhol' },
        { value: 'fr', label: 'Francês' },
        { value: 'de', label: 'Alemão' },
        { value: 'ja', label: 'Japonês' },
      ], help: 'Idioma de destino da tradução' },
      { type: 'textarea', key: 'prompt', label: 'Instruções extras', rows: 2, placeholder: 'Manter tom formal...', help: 'Instruções adicionais para a tradução (opcional)' },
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
      { type: 'input', key: 'items_var', label: 'Lista para percorrer', placeholder: '{{lista_de_itens}}', help: 'A variável que contém a lista de itens' },
      { type: 'input', key: 'item_var', label: 'Nome de cada item', placeholder: 'item', help: 'Como você quer chamar cada item durante o loop' },
    ]
  },
  delay: {
    description: "Pausa o fluxo por um tempo determinado",
    fields: [
      { type: 'number', key: 'delay_seconds', label: 'Tempo de espera', placeholder: '5' },
      { type: 'toggle', key: 'delay_unit', label: 'Unidade de tempo', options: [
        { value: 'seconds', label: 'Segundos' },
        { value: 'minutes', label: 'Minutos' },
        { value: 'hours', label: 'Horas' },
      ] },
    ]
  },
  stop: { fields: [], description: "Encerra a execução do fluxo aqui" },

  // Jestfly Entities
  store_item: {
    description: "Cria ou atualiza um produto na sua loja",
    fields: [
      { type: 'file', key: 'product_image', label: 'Imagem do produto', accept: 'image/*', help: 'Foto principal do produto' },
      { type: 'textarea', key: 'description', label: 'Descrição do produto', rows: 3, help: 'Descreva o produto de forma atraente' },
      { type: 'number', key: 'price', label: 'Preço em JestCoin', placeholder: '100', help: 'Quanto custa em JestCoin' },
      { type: 'toggle', key: 'item_type', label: 'Tipo de produto', options: [
        { value: 'digital', label: 'Digital' },
        { value: 'physical', label: 'Físico' },
        { value: 'nft', label: 'NFT' },
        { value: 'ticket', label: 'Ingresso' },
        { value: 'merch', label: 'Merch' },
      ] },
      { type: 'number', key: 'stock', label: 'Quantidade em estoque', placeholder: '-1', help: 'Use -1 para estoque ilimitado' },
    ]
  },
  airdrop: {
    description: "Distribui recompensas para seus fãs",
    fields: [
      { type: 'textarea', key: 'description', label: 'Sobre a campanha', rows: 2 },
      { type: 'toggle', key: 'reward_type', label: 'Tipo de recompensa', options: [
        { value: 'jestcoin', label: 'JestCoin' },
        { value: 'nft', label: 'NFT' },
        { value: 'merch', label: 'Merch' },
        { value: 'access', label: 'Acesso VIP' },
      ] },
      { type: 'number', key: 'reward_amount', label: 'Quantidade por pessoa', placeholder: '10' },
      { type: 'number', key: 'max_claims', label: 'Total de resgates', placeholder: '100', help: 'Quantas pessoas podem resgatar no total' },
    ]
  },
  nft: {
    description: "Cria um NFT exclusivo",
    fields: [
      { type: 'file', key: 'nft_image', label: 'Imagem do NFT', accept: 'image/*,video/*', help: 'Upload da arte do NFT' },
      { type: 'textarea', key: 'description', label: 'Descrição do NFT', rows: 3 },
      { type: 'toggle', key: 'rarity', label: 'Raridade', options: [
        { value: 'common', label: 'Comum' },
        { value: 'uncommon', label: 'Incomum' },
        { value: 'rare', label: 'Raro' },
        { value: 'epic', label: 'Épico' },
        { value: 'legendary', label: 'Lendário' },
      ] },
      { type: 'select', key: 'token_type', label: 'Tipo de Token', options: [
        { value: 'artwork', label: 'Arte' },
        { value: 'music', label: 'Música' },
        { value: 'collectible', label: 'Colecionável' },
        { value: 'access_pass', label: 'Passe de Acesso' },
        { value: 'membership', label: 'Membro VIP' },
      ] },
      { type: 'number', key: 'price', label: 'Preço', placeholder: '50' },
      { type: 'number', key: 'total_editions', label: 'Total de edições', placeholder: '10', help: 'Quantas cópias existirão' },
    ]
  },
  community_post: {
    description: "Publica na sua comunidade",
    fields: [
      { type: 'file', key: 'media_url', label: 'Mídia do post', accept: 'image/*,video/*', help: 'Imagem ou vídeo para acompanhar o post' },
      { type: 'templates', key: 'content', templateType: 'community_post' },
      { type: 'textarea', key: 'content', label: 'Conteúdo do post', rows: 4 },
      { type: 'toggle', key: 'post_type', label: 'Tipo de post', options: [
        { value: 'general', label: 'Geral' },
        { value: 'announcement', label: 'Anúncio' },
        { value: 'feedback', label: 'Feedback' },
        { value: 'question', label: 'Pergunta' },
        { value: 'showcase', label: 'Showcase' },
      ] },
    ]
  },
  event: {
    description: "Agenda um evento",
    fields: [
      { type: 'textarea', key: 'description', label: 'Sobre o evento', rows: 2 },
      { type: 'date', key: 'date', label: 'Data' },
      { type: 'time', key: 'time_slot', label: 'Horário' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', placeholder: '60' },
    ]
  },
  booking: {
    description: "Gerencia agendamentos e reservas",
    fields: [
      { type: 'textarea', key: 'description', label: 'Detalhes', rows: 2 },
      { type: 'date', key: 'date', label: 'Data' },
      { type: 'time', key: 'time_slot', label: 'Horário' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', placeholder: '60' },
      { type: 'toggle', key: 'booking_type', label: 'Tipo', options: [
        { value: 'consultation', label: 'Consulta' },
        { value: 'performance', label: 'Show' },
        { value: 'collaboration', label: 'Collab' },
        { value: 'interview', label: 'Entrevista' },
      ] },
    ]
  },

  // Users - Enhanced with contextual fields
  user_notify: {
    description: "Envia notificação para um usuário",
    fields: [
      { type: 'toggle', key: 'channel', label: 'Canal de Envio', options: [
        { value: 'push', label: 'Push Notification' },
        { value: 'email', label: 'Email' },
        { value: 'in_app', label: 'Notificação no App' },
        { value: 'all', label: 'Todos os Canais' },
      ] },
      { type: 'toggle', key: 'target_type', label: 'Enviar para', options: [
        { value: 'single', label: 'Um Usuário' },
        { value: 'list', label: 'Lista de Usuários' },
        { value: 'segment', label: 'Segmento' },
      ] },
      { type: 'input', key: 'user_target', label: 'Usuário', placeholder: '{{user.email}} ou email', help: 'Email ou ID do usuário', condition: { key: 'target_type', values: ['single'] } },
      { type: 'input', key: 'user_list', label: 'Lista de Usuários', placeholder: '{{input.users}}', help: 'Variável com array de emails/IDs', condition: { key: 'target_type', values: ['list'] } },
      { type: 'toggle', key: 'segment', label: 'Segmento', options: [
        { value: 'all_fans', label: 'Todos os Fãs' },
        { value: 'active_fans', label: 'Fãs Ativos' },
        { value: 'new_fans', label: 'Novos Fãs' },
        { value: 'top_fans', label: 'Top Fãs' },
      ], condition: { key: 'target_type', values: ['segment'] } },
      { type: 'input', key: 'title', label: 'Título', placeholder: 'Título da notificação', condition: { key: 'channel', values: ['push', 'in_app', 'all'] } },
      { type: 'textarea', key: 'message', label: 'Mensagem', rows: 4, help: 'Use {{user.name}} para personalizar' },
      { type: 'input', key: 'action_url', label: 'URL de Ação', placeholder: 'Link ao clicar (opcional)', condition: { key: 'channel', values: ['push', 'in_app', 'all'] } },
      { type: 'input', key: 'image_url', label: 'Imagem', placeholder: 'URL da imagem (opcional)', condition: { key: 'channel', values: ['push', 'all'] } },
      { type: 'toggle', key: 'priority', label: 'Prioridade', options: [
        { value: 'low', label: 'Baixa' },
        { value: 'normal', label: 'Normal' },
        { value: 'high', label: 'Alta' },
      ] },
    ]
  },
  user_reward: {
    description: "Dá uma recompensa ao usuário",
    fields: [
      { type: 'toggle', key: 'target_type', label: 'Recompensar', options: [
        { value: 'single', label: 'Um Usuário' },
        { value: 'list', label: 'Lista de Usuários' },
        { value: 'current', label: 'Usuário Atual' },
      ] },
      { type: 'input', key: 'user_target', label: 'Usuário', placeholder: 'email ou {{user.id}}', condition: { key: 'target_type', values: ['single'] } },
      { type: 'input', key: 'user_list', label: 'Lista', placeholder: '{{input.winners}}', help: 'Array de emails/IDs', condition: { key: 'target_type', values: ['list'] } },
      { type: 'toggle', key: 'reward_type', label: 'Tipo de Recompensa', options: [
        { value: 'jestcoin', label: 'JestCoin' },
        { value: 'badge', label: 'Emblema' },
        { value: 'nft', label: 'NFT' },
        { value: 'access', label: 'Acesso Especial' },
      ] },
      { type: 'number', key: 'reward_amount', label: 'Quantidade', placeholder: '10', condition: { key: 'reward_type', values: ['jestcoin'] } },
      { type: 'input', key: 'badge_id', label: 'ID do Emblema', placeholder: 'Selecione ou digite ID', condition: { key: 'reward_type', values: ['badge'] } },
      { type: 'input', key: 'nft_id', label: 'ID do NFT', placeholder: '{{input.nft_id}}', condition: { key: 'reward_type', values: ['nft'] } },
      { type: 'input', key: 'access_feature', label: 'Recurso', placeholder: 'Nome do recurso a liberar', condition: { key: 'reward_type', values: ['access'] } },
      { type: 'input', key: 'reason', label: 'Motivo', placeholder: 'Descrição da recompensa (opcional)', help: 'Aparece no histórico do usuário' },
      { type: 'toggle', key: 'notify_user', label: 'Notificar Usuário', options: [
        { value: true, label: 'Sim' },
        { value: false, label: 'Não' },
      ] },
    ]
  },
  user_get: {
    description: "Busca informações de um usuário",
    fields: [
      { type: 'toggle', key: 'search_by', label: 'Buscar por', options: [
        { value: 'email', label: 'Email' },
        { value: 'id', label: 'ID' },
        { value: 'current', label: 'Usuário Atual' },
      ] },
      { type: 'input', key: 'user_email', label: 'Email', placeholder: '{{input.email}}', condition: { key: 'search_by', values: ['email'] } },
      { type: 'input', key: 'user_id', label: 'ID do Usuário', placeholder: '{{input.user_id}}', condition: { key: 'search_by', values: ['id'] } },
      { type: 'input', key: 'fields', label: 'Campos a retornar', placeholder: 'name, email, balance (vazio = todos)', help: 'Separe por vírgula' },
    ]
  },
  user_update: {
    description: "Atualiza dados de um usuário",
    fields: [
      { type: 'toggle', key: 'target_type', label: 'Atualizar', options: [
        { value: 'current', label: 'Usuário Atual' },
        { value: 'specific', label: 'Usuário Específico' },
      ] },
      { type: 'input', key: 'user_target', label: 'Usuário', placeholder: 'email ou ID', condition: { key: 'target_type', values: ['specific'] } },
      { type: 'textarea', key: 'update_data', label: 'Dados a Atualizar (JSON)', rows: 5, placeholder: '{\n  "display_name": "{{input.name}}",\n  "bio": "{{input.bio}}"\n}', help: 'Objeto JSON com campos a atualizar' },
    ]
  },
  user_check: {
    description: "Verifica condições do usuário",
    fields: [
      { type: 'toggle', key: 'check_type', label: 'Verificar', options: [
        { value: 'permission', label: 'Permissão' },
        { value: 'balance', label: 'Saldo' },
        { value: 'ownership', label: 'Propriedade' },
        { value: 'subscription', label: 'Assinatura' },
      ] },
      { type: 'input', key: 'permission_name', label: 'Nome da Permissão', placeholder: 'admin, artist, vip...', condition: { key: 'check_type', values: ['permission'] } },
      { type: 'number', key: 'min_balance', label: 'Saldo Mínimo', placeholder: '100', condition: { key: 'check_type', values: ['balance'] } },
      { type: 'input', key: 'nft_id', label: 'ID do NFT', placeholder: 'Verificar se possui este NFT', condition: { key: 'check_type', values: ['ownership'] } },
      { type: 'input', key: 'subscription_tier', label: 'Nível de Assinatura', placeholder: 'free, premium, vip...', condition: { key: 'check_type', values: ['subscription'] } },
    ]
  },

  // Email - Enhanced with dynamic fields
  email: {
    description: "Envia um email automaticamente",
    fields: [
      { type: 'templates', key: 'body', templateType: 'email' },
      { type: 'input', key: 'to', label: 'Destinatário', placeholder: 'email@exemplo.com', help: 'Use {{user.email}} para enviar ao usuário atual' },
      { type: 'input', key: 'cc', label: 'Cópia (CC)', placeholder: 'Opcional', help: 'Emails separados por vírgula' },
      { type: 'input', key: 'from_name', label: 'Nome do Remetente', placeholder: 'Opcional - usa nome do app' },
      { type: 'input', key: 'subject', label: 'Assunto', help: 'Use variáveis como {{user.name}} para personalizar' },
      { type: 'textarea', key: 'body', label: 'Corpo do Email', rows: 8, help: 'Suporta HTML e variáveis dinâmicas' },
      { type: 'toggle', key: 'format', label: 'Formato', options: [
        { value: 'html', label: 'HTML' },
        { value: 'text', label: 'Texto Puro' },
      ] },
    ]
  },

  // Google Calendar - Contextual fields based on action
  google_calendar: {
    description: "Integra com Google Agenda",
    fields: [
      { type: 'toggle', key: 'calendar_action', label: 'Ação', options: [
        { value: 'create', label: 'Criar Evento' },
        { value: 'list', label: 'Listar Eventos' },
        { value: 'get', label: 'Buscar Evento' },
        { value: 'update', label: 'Atualizar Evento' },
        { value: 'delete', label: 'Excluir Evento' },
      ] },
      // Create/Update fields
      { type: 'input', key: 'event_title', label: 'Título do Evento', condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'textarea', key: 'event_description', label: 'Descrição', rows: 3, condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'datetime', key: 'start_datetime', label: 'Início', condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'datetime', key: 'end_datetime', label: 'Término', condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'input', key: 'location', label: 'Local', placeholder: 'Endereço ou link', condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'input', key: 'attendees', label: 'Participantes', placeholder: 'Emails separados por vírgula', condition: { key: 'calendar_action', values: ['create', 'update'] } },
      { type: 'toggle', key: 'send_notifications', label: 'Enviar Notificações', options: [
        { value: true, label: 'Sim' },
        { value: false, label: 'Não' },
      ], condition: { key: 'calendar_action', values: ['create', 'update', 'delete'] } },
      // Get/Update/Delete fields
      { type: 'input', key: 'event_id', label: 'ID do Evento', help: 'Use {{input.event_id}} do nó anterior', condition: { key: 'calendar_action', values: ['get', 'update', 'delete'] } },
      // List fields
      { type: 'datetime', key: 'time_min', label: 'A partir de', condition: { key: 'calendar_action', values: ['list'] } },
      { type: 'datetime', key: 'time_max', label: 'Até', condition: { key: 'calendar_action', values: ['list'] } },
      { type: 'number', key: 'max_results', label: 'Máximo de resultados', placeholder: '10', condition: { key: 'calendar_action', values: ['list'] } },
      { type: 'input', key: 'search_query', label: 'Buscar por texto', placeholder: 'Opcional', condition: { key: 'calendar_action', values: ['list'] } },
    ]
  },

  // Webhook - Enhanced with method, headers, body
  webhook: {
    description: "Envia dados para uma API externa",
    fields: [
      { type: 'toggle', key: 'method', label: 'Método HTTP', options: [
        { value: 'GET', label: 'GET' },
        { value: 'POST', label: 'POST' },
        { value: 'PUT', label: 'PUT' },
        { value: 'PATCH', label: 'PATCH' },
        { value: 'DELETE', label: 'DELETE' },
      ] },
      { type: 'input', key: 'url', label: 'URL', placeholder: 'https://api.exemplo.com/endpoint', help: 'Suporta variáveis como {{input.id}}' },
      { type: 'toggle', key: 'auth_type', label: 'Autenticação', options: [
        { value: 'none', label: 'Nenhuma' },
        { value: 'bearer', label: 'Bearer Token' },
        { value: 'api_key', label: 'API Key' },
        { value: 'basic', label: 'Basic Auth' },
      ] },
      { type: 'input', key: 'api_key', label: 'Token/Chave', placeholder: 'Seu token ou chave', help: 'Será enviado no header Authorization', condition: { key: 'auth_type', values: ['bearer', 'api_key', 'basic'] } },
      { type: 'textarea', key: 'headers', label: 'Headers (JSON)', rows: 3, placeholder: '{\n  "Content-Type": "application/json"\n}', help: 'Cabeçalhos HTTP adicionais' },
      { type: 'textarea', key: 'body', label: 'Body (JSON)', rows: 5, placeholder: '{\n  "name": "{{user.name}}",\n  "data": {{input}}\n}', help: 'Corpo da requisição em JSON', condition: { key: 'method', values: ['POST', 'PUT', 'PATCH'] } },
      { type: 'input', key: 'query_params', label: 'Query Parameters', placeholder: 'param1={{value}}&param2=test', help: 'Parâmetros de URL', condition: { key: 'method', values: ['GET', 'DELETE'] } },
      { type: 'toggle', key: 'response_type', label: 'Tipo de Resposta', options: [
        { value: 'json', label: 'JSON' },
        { value: 'text', label: 'Texto' },
        { value: 'binary', label: 'Binário' },
      ] },
      { type: 'number', key: 'timeout', label: 'Timeout (segundos)', placeholder: '30' },
      { type: 'toggle', key: 'retry_on_error', label: 'Tentar novamente em erro', options: [
        { value: true, label: 'Sim' },
        { value: false, label: 'Não' },
      ] },
    ]
  },
  
  // API Call - For consuming REST APIs
  api_call: {
    description: "Faz requisições para APIs REST externas",
    fields: [
      { type: 'toggle', key: 'method', label: 'Método HTTP', options: [
        { value: 'GET', label: 'GET' },
        { value: 'POST', label: 'POST' },
        { value: 'PUT', label: 'PUT' },
        { value: 'DELETE', label: 'DELETE' },
      ] },
      { type: 'input', key: 'url', label: 'URL da API', placeholder: 'https://api.exemplo.com/data', help: 'Endpoint da API' },
      { type: 'toggle', key: 'auth_type', label: 'Autenticação', options: [
        { value: 'none', label: 'Nenhuma' },
        { value: 'bearer', label: 'Bearer Token' },
        { value: 'api_key', label: 'API Key (Header)' },
        { value: 'basic', label: 'Basic Auth' },
      ] },
      { type: 'input', key: 'api_key', label: 'Token/Chave', placeholder: 'Seu token ou chave', condition: { key: 'auth_type', values: ['bearer', 'api_key', 'basic'] } },
      { type: 'textarea', key: 'query_params', label: 'Query Parameters (JSON)', rows: 2, placeholder: '{\n  "search": "{{input}}",\n  "limit": 10\n}', help: 'Parâmetros de query em JSON' },
      { type: 'textarea', key: 'headers', label: 'Headers (JSON)', rows: 2, placeholder: '{"Content-Type": "application/json"}' },
      { type: 'textarea', key: 'body_template', label: 'Body Template (JSON)', rows: 4, placeholder: '{\n  "data": "{{input}}"\n}', help: 'Corpo da requisição - use {{input}} para dados anteriores', condition: { key: 'method', values: ['POST', 'PUT'] } },
      { type: 'input', key: 'response_path', label: 'Caminho da Resposta', placeholder: 'data.results', help: 'Extrair parte específica da resposta (ex: data.items)' },
    ]
  },

  webhook_trigger: {
    description: "Recebe dados de sistemas externos",
    fields: [
      { type: 'input', key: 'webhook_url', label: 'URL do Webhook', readOnly: true, help: 'Copie esta URL e configure no sistema externo' },
      { type: 'toggle', key: 'auth_type', label: 'Autenticação', options: [
        { value: 'none', label: 'Nenhuma' },
        { value: 'token', label: 'Token' },
        { value: 'signature', label: 'Assinatura' },
      ] },
      { type: 'input', key: 'auth_token', label: 'Token de Autenticação', help: 'Token secreto para validar requisições', condition: { key: 'auth_type', values: ['token'] } },
      { type: 'input', key: 'secret_key', label: 'Chave Secreta', help: 'Chave para validar assinatura HMAC', condition: { key: 'auth_type', values: ['signature'] } },
      { type: 'toggle', key: 'allowed_methods', label: 'Métodos Aceitos', options: [
        { value: 'POST', label: 'POST' },
        { value: 'GET', label: 'GET' },
        { value: 'any', label: 'Qualquer' },
      ] },
    ]
  },

  // Admin
  admin_theme: {
    description: "Altera as cores e tema do app",
    fields: [
      { type: 'color', key: 'accent_color', label: 'Cor principal' },
      { type: 'toggle', key: 'theme_mode', label: 'Modo', options: [
        { value: 'dark', label: 'Escuro' },
        { value: 'light', label: 'Claro' },
      ] },
    ]
  },
  admin_broadcast: {
    description: "Envia mensagem para muitos usuários",
    fields: [
      { type: 'textarea', key: 'message', label: 'Mensagem', rows: 4 },
      { type: 'toggle', key: 'audience', label: 'Quem recebe?', options: [
        { value: 'all', label: 'Todos' },
        { value: 'fans', label: 'Fãs' },
        { value: 'artists', label: 'Artistas' },
        { value: 'staff', label: 'Equipe' },
      ] },
    ]
  },

  // Utilities
  code: {
    description: "Executa código personalizado (avançado)",
    fields: [
      { type: 'textarea', key: 'code', label: 'Código JavaScript', rows: 10, placeholder: '// Seu código aqui\nreturn input;', help: 'Para usuários avançados. Acesse dados com a variável "input"' },
    ]
  },
  transform: {
    description: "Transforma e formata dados",
    fields: [
      { type: 'textarea', key: 'transform', label: 'Transformação', rows: 4, placeholder: '{ nome: input.title, valor: input.price * 2 }', help: 'Defina como os dados devem ser reformatados' },
    ]
  },
  log: {
    description: "Registra informações para debug",
    fields: [
      { type: 'input', key: 'message', label: 'Mensagem para registrar', placeholder: '{{input}}' },
    ]
  },
  
  // Career Nodes
  job_application: {
    description: "Gerencia candidaturas a vagas de emprego",
    fields: [
      { type: 'input', key: 'company', label: 'Empresa', placeholder: 'Nome da empresa' },
      { type: 'input', key: 'position', label: 'Cargo', placeholder: 'Título da vaga' },
      { type: 'textarea', key: 'description', label: 'Descrição', rows: 3 },
      { type: 'toggle', key: 'application_status', label: 'Status', options: [
        { value: 'applied', label: 'Candidatado' },
        { value: 'interview', label: 'Entrevista' },
        { value: 'offer', label: 'Proposta' },
        { value: 'rejected', label: 'Rejeitado' },
        { value: 'accepted', label: 'Aceito' },
      ] },
      { type: 'date', key: 'application_date', label: 'Data de Aplicação' },
      { type: 'input', key: 'salary_range', label: 'Faixa Salarial', placeholder: 'R$ 5.000 - R$ 8.000' },
    ]
  },
  interview_schedule: {
    description: "Agenda e gerencia entrevistas",
    fields: [
      { type: 'input', key: 'company', label: 'Empresa' },
      { type: 'input', key: 'interviewer', label: 'Entrevistador', placeholder: 'Nome da pessoa' },
      { type: 'datetime', key: 'interview_datetime', label: 'Data e Hora' },
      { type: 'number', key: 'duration_minutes', label: 'Duração (minutos)', placeholder: '60' },
      { type: 'input', key: 'location', label: 'Local/Link', placeholder: 'Presencial ou link de videochamada' },
      { type: 'textarea', key: 'notes', label: 'Notas de Preparação', rows: 3 },
    ]
  },
  career_goal: {
    description: "Define e rastreia metas de carreira",
    fields: [
      { type: 'input', key: 'goal_title', label: 'Meta' },
      { type: 'textarea', key: 'description', label: 'Descrição', rows: 2 },
      { type: 'date', key: 'target_date', label: 'Alcançar até' },
      { type: 'toggle', key: 'priority', label: 'Prioridade', options: [
        { value: 'low', label: 'Baixa' },
        { value: 'medium', label: 'Média' },
        { value: 'high', label: 'Alta' },
      ] },
    ]
  },
  
  // Finance Nodes
  expense: {
    description: "Registra uma despesa/gasto",
    fields: [
      { type: 'input', key: 'expense_title', label: 'Descrição' },
      { type: 'number', key: 'amount', label: 'Valor (R$)' },
      { type: 'toggle', key: 'category', label: 'Categoria', options: [
        { value: 'marketing', label: 'Marketing' },
        { value: 'production', label: 'Produção' },
        { value: 'equipment', label: 'Equipamento' },
        { value: 'travel', label: 'Viagem' },
        { value: 'other', label: 'Outro' },
      ] },
      { type: 'date', key: 'expense_date', label: 'Data' },
    ]
  },
  income: {
    description: "Registra uma receita/ganho",
    fields: [
      { type: 'input', key: 'income_title', label: 'Origem' },
      { type: 'number', key: 'amount', label: 'Valor (R$)' },
      { type: 'toggle', key: 'source', label: 'Tipo', options: [
        { value: 'show', label: 'Show' },
        { value: 'merch', label: 'Merch' },
        { value: 'streaming', label: 'Streaming' },
        { value: 'nft', label: 'NFT' },
        { value: 'other', label: 'Outro' },
      ] },
      { type: 'date', key: 'income_date', label: 'Data' },
    ]
  },
  invoice: {
    description: "Cria fatura para serviços",
    fields: [
      { type: 'input', key: 'client_name', label: 'Cliente' },
      { type: 'input', key: 'client_email', label: 'Email do Cliente' },
      { type: 'textarea', key: 'services', label: 'Serviços Prestados', rows: 3 },
      { type: 'number', key: 'total_amount', label: 'Valor Total (R$)' },
      { type: 'date', key: 'due_date', label: 'Vencimento' },
    ]
  },
  financial_report: {
    description: "Gera relatório financeiro",
    fields: [
      { type: 'date', key: 'start_date', label: 'Data Inicial' },
      { type: 'date', key: 'end_date', label: 'Data Final' },
      { type: 'toggle', key: 'report_type', label: 'Tipo', options: [
        { value: 'summary', label: 'Resumo' },
        { value: 'detailed', label: 'Detalhado' },
        { value: 'chart', label: 'Gráfico' },
      ] },
    ]
  },
  
  // Personal Life Nodes
  habit_tracker: {
    description: "Rastreia hábitos diários",
    fields: [
      { type: 'input', key: 'habit_name', label: 'Hábito' },
      { type: 'toggle', key: 'frequency', label: 'Frequência', options: [
        { value: 'daily', label: 'Diário' },
        { value: 'weekly', label: 'Semanal' },
        { value: 'custom', label: 'Personalizado' },
      ] },
      { type: 'number', key: 'target_count', label: 'Meta (vezes)', placeholder: '7' },
    ]
  },
  goal_setter: {
    description: "Define metas pessoais",
    fields: [
      { type: 'input', key: 'goal_title', label: 'Meta' },
      { type: 'textarea', key: 'description', label: 'Por que essa meta?', rows: 2 },
      { type: 'date', key: 'target_date', label: 'Alcançar até' },
      { type: 'toggle', key: 'category', label: 'Área', options: [
        { value: 'health', label: 'Saúde' },
        { value: 'learning', label: 'Aprendizado' },
        { value: 'relationship', label: 'Relacionamentos' },
        { value: 'finance', label: 'Finanças' },
        { value: 'career', label: 'Carreira' },
      ] },
    ]
  },
  reminder: {
    description: "Cria lembretes automáticos",
    fields: [
      { type: 'input', key: 'reminder_title', label: 'Lembrete' },
      { type: 'datetime', key: 'remind_at', label: 'Quando lembrar' },
      { type: 'toggle', key: 'channel', label: 'Enviar por', options: [
        { value: 'push', label: 'Notificação' },
        { value: 'email', label: 'Email' },
        { value: 'whatsapp', label: 'WhatsApp' },
      ] },
    ]
  },
  journal_entry: {
    description: "Entrada de diário pessoal",
    fields: [
      { type: 'textarea', key: 'content', label: 'O que aconteceu hoje?', rows: 6 },
      { type: 'toggle', key: 'mood', label: 'Como você se sente?', options: [
        { value: 'great', label: '😄 Ótimo' },
        { value: 'good', label: '🙂 Bem' },
        { value: 'okay', label: '😐 Ok' },
        { value: 'bad', label: '😔 Mal' },
      ] },
    ]
  },
  
  // Social Media Nodes
  social_post: {
    description: "Publica em redes sociais",
    fields: [
      { type: 'textarea', key: 'content', label: 'Conteúdo do Post', rows: 4 },
      { type: 'file', key: 'media_url', label: 'Mídia', accept: 'image/*,video/*' },
      { type: 'toggle', key: 'platforms', label: 'Plataformas', options: [
        { value: 'instagram', label: 'Instagram' },
        { value: 'twitter', label: 'Twitter' },
        { value: 'facebook', label: 'Facebook' },
        { value: 'tiktok', label: 'TikTok' },
      ] },
      { type: 'input', key: 'hashtags', label: 'Hashtags', placeholder: '#musica #arte' },
    ]
  },
  schedule_post: {
    description: "Agenda publicação futura",
    fields: [
      { type: 'textarea', key: 'content', label: 'Conteúdo', rows: 4 },
      { type: 'datetime', key: 'publish_at', label: 'Publicar em' },
      { type: 'toggle', key: 'platform', label: 'Plataforma', options: [
        { value: 'instagram', label: 'Instagram' },
        { value: 'twitter', label: 'Twitter' },
        { value: 'facebook', label: 'Facebook' },
      ] },
    ]
  },
  social_analytics: {
    description: "Analisa métricas de redes sociais",
    fields: [
      { type: 'toggle', key: 'platform', label: 'Plataforma', options: [
        { value: 'instagram', label: 'Instagram' },
        { value: 'twitter', label: 'Twitter' },
        { value: 'youtube', label: 'YouTube' },
      ] },
      { type: 'toggle', key: 'metric', label: 'Métrica', options: [
        { value: 'followers', label: 'Seguidores' },
        { value: 'engagement', label: 'Engajamento' },
        { value: 'reach', label: 'Alcance' },
      ] },
    ]
  },
};

export default function FriendlyNodeEditor({ node, onUpdate, onDelete, onClose }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_CONFIG[node.type] || {};
  const Icon = config?.icon;
  const nodeFields = NODE_FIELDS[node.type] || { fields: [], description: "Configure este nó" };
  
  // Get validation status
  const validation = validateNode({ ...node, data });
  const hasErrors = !validation.valid;

  const handleChange = (key, value) => {
    const newData = { ...data, [key]: value };
    setData(newData);
    onUpdate(node.id, { data: newData });
  };

  const renderField = (field) => {
    switch (field.type) {
      case 'input':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <SmartInput
            key={field.key}
            label={field.label}
            help={field.help}
            tip={field.tip}
            value={data[field.key]}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            readOnly={field.readOnly}
          />
        );
      case 'number':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <SmartInput
            key={field.key}
            type="number"
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(e) => handleChange(field.key, Number(e.target.value))}
            placeholder={field.placeholder}
            showVariablePicker={false}
          />
        );
      case 'textarea':
        // Check condition if exists (supports both single value and array of values)
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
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
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <SmartSelect
            key={field.key}
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
            options={field.options}
          />
        );
      case 'toggle':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <ToggleButtons
            key={field.key}
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
            options={field.options}
            columns={field.columns || 2}
          />
        );
      case 'slider':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <SmartSlider
            key={field.key}
            label={field.label}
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
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <DateTimePicker
            key={field.key}
            type="date"
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'time':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <DateTimePicker
            key={field.key}
            type="time"
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'datetime':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <DateTimePicker
            key={field.key}
            type="datetime-local"
            label={field.label}
            help={field.help}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
          />
        );
      case 'file':
        // Check condition if exists
        if (field.condition) {
          const conditionValue = data[field.condition.key];
          if (field.condition.values) {
            if (!field.condition.values.includes(conditionValue)) return null;
          } else if (conditionValue !== field.condition.value) {
            return null;
          }
        }
        return (
          <NodeFileUpload
            key={field.key}
            label={field.label}
            value={data[field.key]}
            onChange={(v) => handleChange(field.key, v)}
            accept={field.accept || 'image/*'}
            help={field.help}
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

        {/* Help Banner with detailed explanation */}
        {(() => {
          const help = getNodeHelp(node.type);
          return (
            <HelpBanner
              title={help.title}
              description={help.description || nodeFields.description}
              tips={help.tips || []}
              example={help.example}
              variant="tip"
              collapsible={true}
              defaultExpanded={false}
            />
          );
        })()}
        
        {/* Validation Errors */}
        {hasErrors && (
          <div className="mt-3 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-xs font-medium text-red-400 mb-1">⚠️ Campos obrigatórios:</p>
            {validation.errors.map((err, i) => (
              <p key={i} className="text-xs text-red-300">• {err.message}</p>
            ))}
          </div>
        )}
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {/* Image URL - always available */}
        <SmartInput
          label="Imagem do Nó"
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