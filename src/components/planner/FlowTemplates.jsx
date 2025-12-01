import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Gift, Store, Megaphone, Mail, Bot, Calendar,
  ChevronRight, Check, Loader2, Zap, Users, Image
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const FLOW_TEMPLATES = [
  {
    id: 'artist_launch',
    title: 'Lançamento de Artista',
    description: 'Fluxo completo de lançamento com NFT, airdrop e posts',
    icon: Sparkles,
    color: 'purple',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Início do Lançamento' } },
      { id: 'n2', type: 'image_gen', x: 400, y: 100, data: { title: 'Arte Principal', prompt: 'Arte de lançamento profissional, cores vibrantes, estilo moderno' } },
      { id: 'n3', type: 'nft', x: 700, y: 50, data: { title: 'NFT Exclusivo', rarity: 'legendary', total_editions: 50 } },
      { id: 'n4', type: 'airdrop', x: 700, y: 200, data: { title: 'Airdrop para Fãs', reward_type: 'jestcoin', reward_amount: 20, max_claims: 200 } },
      { id: 'n5', type: 'community_post', x: 1000, y: 100, data: { title: 'Anúncio', content: 'Grande lançamento hoje! 🚀', post_type: 'announcement' } },
      { id: 'n6', type: 'admin_broadcast', x: 1300, y: 100, data: { title: 'Notificar Todos', audience: 'all', message: 'Novo lançamento disponível!' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n2', target: 'n4' },
      { id: 'e4', source: 'n3', target: 'n5' },
      { id: 'e5', source: 'n4', target: 'n5' },
      { id: 'e6', source: 'n5', target: 'n6' },
    ]
  },
  {
    id: 'event_planning',
    title: 'Planejamento de Evento',
    description: 'Organizar evento com calendário e notificações',
    icon: Calendar,
    color: 'emerald',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Criar Evento' } },
      { id: 'n2', type: 'event', x: 400, y: 100, data: { title: 'Agendar Evento', date: '2025-12-15', time_slot: '20:00', duration_minutes: 120 } },
      { id: 'n3', type: 'google_calendar', x: 700, y: 100, data: { title: 'Adicionar ao Calendário', calendar_action: 'create' } },
      { id: 'n4', type: 'admin_broadcast', x: 1000, y: 100, data: { title: 'Anunciar Evento', audience: 'fans' } },
      { id: 'n5', type: 'delay', x: 1300, y: 100, data: { title: 'Aguardar 1h antes', delay_seconds: 1, delay_unit: 'hours' } },
      { id: 'n6', type: 'user_notify', x: 1600, y: 100, data: { title: 'Lembrete', channel: 'push', message: 'Evento começa em 1 hora!' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n4', target: 'n5' },
      { id: 'e5', source: 'n5', target: 'n6' },
    ]
  },
  {
    id: 'monthly_finance',
    title: 'Relatório Financeiro Mensal',
    description: 'Gerar e enviar relatório de finanças todo mês',
    icon: Store,
    color: 'cyan',
    nodes: [
      { id: 'n1', type: 'schedule', x: 100, y: 100, data: { title: 'Todo dia 1', interval: 'monthly', time: '09:00' } },
      { id: 'n2', type: 'financial_report', x: 400, y: 100, data: { title: 'Gerar Relatório' } },
      { id: 'n3', type: 'llm', x: 700, y: 100, data: { title: 'Analisar', prompt: 'Analise este relatório financeiro e dê insights: {{input}}' } },
      { id: 'n4', type: 'note', x: 1000, y: 100, data: { title: 'Salvar Análise' } },
      { id: 'n5', type: 'email', x: 1300, y: 100, data: { title: 'Enviar Email', subject: 'Relatório Mensal', body: '{{input.text}}' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n4', target: 'n5' },
    ]
  },
  {
    id: 'airdrop_campaign',
    title: 'Campanha de Airdrop',
    description: 'Distribuição automatizada de recompensas para fãs',
    icon: Gift,
    color: 'amber',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Início' } },
      { id: 'n2', type: 'user_get', x: 400, y: 100, data: { title: 'Verificar Usuário', search_by: 'current' } },
      { id: 'n3', type: 'condition', x: 700, y: 100, data: { title: 'Já Resgatou?', condition: '{{user.claimed}} == false' } },
      { id: 'n4', type: 'user_reward', x: 1000, y: 50, data: { title: 'Dar Recompensa', reward_type: 'jestcoin', reward_amount: 10 } },
      { id: 'n5', type: 'user_notify', x: 1300, y: 50, data: { title: 'Notificar', channel: 'push', message: 'Parabéns! Você ganhou 10 JestCoins!' } },
      { id: 'n6', type: 'stop', x: 1000, y: 200, data: { title: 'Já Resgatou' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n3', target: 'n6' },
      { id: 'e5', source: 'n4', target: 'n5' },
    ]
  },
  {
    id: 'welcome_flow',
    title: 'Boas-vindas Automático',
    description: 'Enviar email e recompensa para novos usuários',
    icon: Mail,
    color: 'blue',
    nodes: [
      { id: 'n1', type: 'event_trigger', x: 100, y: 100, data: { title: 'Novo Usuário' } },
      { id: 'n2', type: 'delay', x: 400, y: 100, data: { title: 'Aguardar 5min', delay_seconds: 300, delay_unit: 'seconds' } },
      { id: 'n3', type: 'email', x: 700, y: 100, data: { title: 'Email Boas-vindas', to: '{{user.email}}', subject: 'Bem-vindo!', body: 'Olá {{user.name}}!' } },
      { id: 'n4', type: 'user_reward', x: 1000, y: 100, data: { title: 'Bônus Inicial', reward_type: 'jestcoin', reward_amount: 50 } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
    ]
  },
  {
    id: 'content_generation',
    title: 'Gerador de Conteúdo',
    description: 'IA cria texto e imagem para posts',
    icon: Bot,
    color: 'violet',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Início' } },
      { id: 'n2', type: 'text_input', x: 400, y: 100, data: { title: 'Tema do Post', placeholder: 'Digite o tema...' } },
      { id: 'n3', type: 'llm', x: 700, y: 100, data: { title: 'Gerar Texto', prompt: 'Crie um post engajador sobre: {{input}}', temperature: 0.8 } },
      { id: 'n4', type: 'image_gen', x: 1000, y: 100, data: { title: 'Gerar Imagem', prompt: 'Imagem para post sobre: {{input}}', style: 'artistic' } },
      { id: 'n5', type: 'community_post', x: 1300, y: 100, data: { title: 'Publicar', post_type: 'showcase' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n4', target: 'n5' },
    ]
  },
  {
    id: 'nft_drop',
    title: 'Lançamento de NFT',
    description: 'Criar e distribuir NFTs automaticamente',
    icon: Sparkles,
    color: 'purple',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Início do Drop' } },
      { id: 'n2', type: 'image_gen', x: 400, y: 100, data: { title: 'Gerar Arte', prompt: 'Arte NFT abstrata, cores vibrantes, estilo digital' } },
      { id: 'n3', type: 'nft', x: 700, y: 100, data: { title: 'Criar NFT', rarity: 'rare', token_type: 'collectible', total_editions: 100 } },
      { id: 'n4', type: 'admin_broadcast', x: 1000, y: 100, data: { title: 'Anunciar', message: 'Novo NFT disponível!', audience: 'fans' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
    ]
  },
  {
    id: 'scheduled_post',
    title: 'Post Agendado',
    description: 'Publicar conteúdo em horário específico',
    icon: Calendar,
    color: 'teal',
    nodes: [
      { id: 'n1', type: 'schedule', x: 100, y: 100, data: { title: 'Todo dia 9h', interval: 'daily', time: '09:00' } },
      { id: 'n2', type: 'llm', x: 400, y: 100, data: { title: 'Gerar Conteúdo', prompt: 'Crie uma dica do dia sobre música' } },
      { id: 'n3', type: 'community_post', x: 700, y: 100, data: { title: 'Publicar Dica', post_type: 'general' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
    ]
  },
  {
    id: 'api_integration',
    title: 'Integração com API',
    description: 'Consumir API externa e processar dados',
    icon: Zap,
    color: 'slate',
    nodes: [
      { id: 'n1', type: 'start', x: 100, y: 100, data: { title: 'Início' } },
      { id: 'n2', type: 'api_call', x: 400, y: 100, data: { title: 'Buscar Dados', url: 'https://api.example.com/data', method: 'GET' } },
      { id: 'n3', type: 'transform', x: 700, y: 100, data: { title: 'Processar', transform: '{ items: input.data }' } },
      { id: 'n4', type: 'loop', x: 1000, y: 100, data: { title: 'Para Cada', items_var: '{{items}}', item_var: 'item' } },
      { id: 'n5', type: 'log', x: 1300, y: 100, data: { title: 'Registrar', message: '{{item.name}}' } },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
      { id: 'e3', source: 'n3', target: 'n4' },
      { id: 'e4', source: 'n4', target: 'n5' },
    ]
  },
];

const COLOR_MAP = {
  amber: 'bg-amber-500/20 border-amber-500/40 text-amber-400',
  blue: 'bg-blue-500/20 border-blue-500/40 text-blue-400',
  violet: 'bg-violet-500/20 border-violet-500/40 text-violet-400',
  purple: 'bg-purple-500/20 border-purple-500/40 text-purple-400',
  teal: 'bg-teal-500/20 border-teal-500/40 text-teal-400',
  slate: 'bg-slate-500/20 border-slate-500/40 text-slate-400',
};

export default function FlowTemplates({ onApplyTemplate, onClose }) {
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [applying, setApplying] = useState(false);

  const handleApply = () => {
    if (!selectedTemplate) return;
    setApplying(true);
    
    // Generate unique IDs
    const timestamp = Date.now();
    const nodes = selectedTemplate.nodes.map((n, i) => ({
      ...n,
      id: `node-${timestamp}-${i}`
    }));
    
    const idMap = {};
    selectedTemplate.nodes.forEach((n, i) => {
      idMap[n.id] = nodes[i].id;
    });
    
    const edges = selectedTemplate.edges.map((e, i) => ({
      ...e,
      id: `edge-${timestamp}-${i}`,
      source: idMap[e.source],
      target: idMap[e.target]
    }));

    setTimeout(() => {
      onApplyTemplate(nodes, edges);
      toast.success(`Template "${selectedTemplate.title}" aplicado!`);
      setApplying(false);
      onClose();
    }, 500);
  };

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 w-[700px] max-h-[80vh] bg-gray-900/98 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <div>
          <h2 className="text-lg font-semibold text-white">Templates de Fluxo</h2>
          <p className="text-sm text-gray-500">Escolha um modelo para começar rapidamente</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      {/* Templates Grid */}
      <div className="p-6 grid grid-cols-2 gap-4 max-h-[400px] overflow-y-auto">
        {FLOW_TEMPLATES.map(template => {
          const Icon = template.icon;
          const isSelected = selectedTemplate?.id === template.id;
          
          return (
            <motion.button
              key={template.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedTemplate(template)}
              className={cn(
                "p-4 rounded-xl border-2 text-left transition-all",
                isSelected 
                  ? "border-primary bg-primary/10" 
                  : "border-gray-700 bg-gray-800/50 hover:border-gray-600"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn("p-2 rounded-lg border", COLOR_MAP[template.color])}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white">{template.title}</h3>
                    {isSelected && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{template.description}</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-gray-600">
                    <span>{template.nodes.length} nós</span>
                    <span>•</span>
                    <span>{template.edges.length} conexões</span>
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Preview & Actions */}
      {selectedTemplate && (
        <div className="px-6 py-4 border-t border-gray-800 bg-gray-800/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-lg border", COLOR_MAP[selectedTemplate.color])}>
                <selectedTemplate.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-white">{selectedTemplate.title}</p>
                <p className="text-xs text-gray-500">
                  {selectedTemplate.nodes.length} nós serão adicionados ao canvas
                </p>
              </div>
            </div>
            <Button onClick={handleApply} disabled={applying} className="bg-primary hover:bg-primary/90">
              {applying ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <ChevronRight className="w-4 h-4 mr-2" />
              )}
              Aplicar Template
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export { FLOW_TEMPLATES };