import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Search, ChevronDown, ChevronRight, GripVertical, MessageSquare,
  Image, Music, Mail, Bell, Timer, Code, Database, Webhook,
  Brain, Wand2, Filter, Split, Merge, Hash, Type, Users, CreditCard,
  Settings, Shield, BarChart3, Palette, Navigation, Layers, Globe,
  Ticket, ShoppingBag, Coins, Trophy, Heart, Share2, Radio,
  FileUp, Link2, Repeat, GitBranch, PlayCircle, PauseCircle, Clock,
  AlertTriangle, CheckCircle, XCircle, HelpCircle, Info, Bookmark,
  Briefcase, DollarSign, TrendingDown, TrendingUp, PieChart, Target,
  BookOpen, Smile, Star, CheckSquare
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { FileTreePanel } from './ObsidianNotes';

// Complete node categories
const NODE_CATEGORIES = {
  triggers: {
    label: "Triggers",
    icon: PlayCircle,
    color: "emerald",
    nodes: [
      { type: "start", label: "Start", icon: PlayCircle, description: "Flow start point" },
      { type: "schedule", label: "Schedule", icon: Clock, description: "Time-based trigger" },
      { type: "webhook_trigger", label: "Webhook", icon: Webhook, description: "External webhook trigger" },
      { type: "event_trigger", label: "Event", icon: Radio, description: "On entity event" },
    ]
  },
  inputs: {
    label: "Inputs",
    icon: MessageSquare,
    color: "blue",
    nodes: [
      { type: "note", label: "Note", icon: FileText, description: "Rich text note" },
      { type: "text_input", label: "Text Input", icon: Type, description: "User text field" },
      { type: "file_input", label: "File Upload", icon: FileUp, description: "File/image upload" },
      { type: "form", label: "Form", icon: Layers, description: "Multi-field form" },
    ]
  },
  ai: {
    label: "AI / LLM",
    icon: Brain,
    color: "violet",
    nodes: [
      { type: "llm", label: "LLM Prompt", icon: Bot, description: "Generate text with AI" },
      { type: "image_gen", label: "Image Gen", icon: Wand2, description: "Generate images" },
      { type: "analyzer", label: "Analyzer", icon: Brain, description: "Analyze content" },
      { type: "summarizer", label: "Summarizer", icon: FileText, description: "Summarize text" },
      { type: "translator", label: "Translator", icon: Globe, description: "Translate content" },
    ]
  },
  logic: {
    label: "Logic & Flow",
    icon: GitBranch,
    color: "cyan",
    nodes: [
      { type: "condition", label: "Condition", icon: Filter, description: "If/else branching" },
      { type: "switch", label: "Switch", icon: GitBranch, description: "Multiple branches" },
      { type: "loop", label: "Loop", icon: Repeat, description: "Iterate items" },
      { type: "merge", label: "Merge", icon: Merge, description: "Combine inputs" },
      { type: "delay", label: "Delay", icon: Timer, description: "Wait time" },
      { type: "stop", label: "Stop", icon: PauseCircle, description: "End flow" },
    ]
  },
  jestfly: {
    label: "Jestfly Entities",
    icon: Database,
    color: "pink",
    nodes: [
      { type: "store_item", label: "Store Item", icon: Store, description: "Create product" },
      { type: "airdrop", label: "Airdrop", icon: Gift, description: "Airdrop campaign" },
      { type: "nft", label: "NFT/Token", icon: Sparkles, description: "Mint NFT" },
      { type: "community_post", label: "Post", icon: Megaphone, description: "Community post" },
      { type: "event", label: "Event", icon: Calendar, description: "Schedule event" },
      { type: "booking", label: "Booking", icon: Ticket, description: "Create booking" },
      { type: "transaction", label: "Transaction", icon: Coins, description: "JestCoin transfer" },
    ]
  },
  users: {
    label: "Users & Profiles",
    icon: Users,
    color: "amber",
    nodes: [
      { type: "user_get", label: "Get User", icon: Users, description: "Fetch user data" },
      { type: "user_update", label: "Update User", icon: Users, description: "Update profile" },
      { type: "user_notify", label: "Notify User", icon: Bell, description: "Send notification" },
      { type: "user_reward", label: "Reward User", icon: Trophy, description: "Give reward" },
      { type: "user_check", label: "Check User", icon: Shield, description: "Verify permissions" },
    ]
  },
  admin: {
    label: "Admin Controls",
    icon: Settings,
    color: "red",
    nodes: [
      { type: "admin_config", label: "Platform Config", icon: Settings, description: "Update config" },
      { type: "admin_nav", label: "Navigation", icon: Navigation, description: "Update nav" },
      { type: "admin_theme", label: "Theme", icon: Palette, description: "Change theme" },
      { type: "admin_module", label: "Modules", icon: Layers, description: "Toggle modules" },
      { type: "admin_analytics", label: "Analytics", icon: BarChart3, description: "Get analytics" },
      { type: "admin_broadcast", label: "Broadcast", icon: Radio, description: "Mass message" },
    ]
  },
  integrations: {
    label: "Integrations",
    icon: Link2,
    color: "slate",
    nodes: [
      { type: "email", label: "Send Email", icon: Mail, description: "Email notification" },
      { type: "notification", label: "Push Notify", icon: Bell, description: "Push notification" },
      { type: "webhook", label: "Webhook Call", icon: Webhook, description: "HTTP request" },
      { type: "api_call", label: "API Call", icon: Globe, description: "REST API request" },
      { type: "google_calendar", label: "Google Calendar", icon: Calendar, description: "Calendar sync" },
      { type: "social_share", label: "Social Share", icon: Share2, description: "Share content" },
    ]
  },
  utilities: {
    label: "Utilities",
    icon: Zap,
    color: "gray",
    nodes: [
      { type: "code", label: "Code Block", icon: Code, description: "Custom JS" },
      { type: "transform", label: "Transform", icon: Zap, description: "Data transform" },
      { type: "validate", label: "Validate", icon: CheckCircle, description: "Validate data" },
      { type: "log", label: "Log", icon: Info, description: "Debug log" },
      { type: "error", label: "Error", icon: AlertTriangle, description: "Throw error" },
    ]
  },
  
  career: {
    label: "Carreira",
    icon: Briefcase,
    color: "indigo",
    nodes: [
      { type: "job_application", label: "Candidatura", icon: FileText, description: "Gerenciar aplicações" },
      { type: "interview_schedule", label: "Agendar Entrevista", icon: Calendar, description: "Marcar entrevista" },
      { type: "career_goal", label: "Meta de Carreira", icon: Trophy, description: "Definir objetivos" },
      { type: "skill_tracker", label: "Habilidades", icon: Star, description: "Rastrear skills" },
      { type: "networking", label: "Networking", icon: Users, description: "Gerir contatos" },
    ]
  },
  
  finance: {
    label: "Finanças",
    icon: DollarSign,
    color: "emerald",
    nodes: [
      { type: "expense", label: "Despesa", icon: TrendingDown, description: "Registrar gasto" },
      { type: "income", label: "Receita", icon: TrendingUp, description: "Registrar ganho" },
      { type: "invoice", label: "Fatura", icon: FileText, description: "Criar fatura" },
      { type: "budget", label: "Orçamento", icon: PieChart, description: "Planejar gastos" },
      { type: "financial_report", label: "Relatório", icon: BarChart3, description: "Gerar relatório" },
    ]
  },
  
  personal: {
    label: "Vida Pessoal",
    icon: Heart,
    color: "rose",
    nodes: [
      { type: "habit_tracker", label: "Hábito", icon: CheckSquare, description: "Rastrear hábito" },
      { type: "goal_setter", label: "Meta Pessoal", icon: Target, description: "Definir meta" },
      { type: "reminder", label: "Lembrete", icon: Bell, description: "Criar lembrete" },
      { type: "journal_entry", label: "Diário", icon: BookOpen, description: "Entrada de diário" },
      { type: "mood_tracker", label: "Humor", icon: Smile, description: "Registrar humor" },
    ]
  },
  
  social: {
    label: "Redes Sociais",
    icon: Share2,
    color: "purple",
    nodes: [
      { type: "social_post", label: "Post Social", icon: MessageSquare, description: "Publicar em redes" },
      { type: "schedule_post", label: "Agendar Post", icon: Clock, description: "Agendar publicação" },
      { type: "social_analytics", label: "Analytics", icon: TrendingUp, description: "Analisar métricas" },
      { type: "hashtag_research", label: "Hashtags", icon: Hash, description: "Pesquisar hashtags" },
      { type: "engagement_tracker", label: "Engajamento", icon: Heart, description: "Rastrear interações" },
    ]
  },
};

// Flatten all nodes for search
const ALL_NODES = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) => 
  cat.nodes.map(node => ({ ...node, category: catKey, categoryLabel: cat.label, categoryColor: cat.color }))
);

export default function NodeSidebar({ collapsed = false, onDragStart, onAddNote, onEditNote }) {
  const [activeTab, setActiveTab] = useState('nodes');
  const [search, setSearch] = useState("");
  const [expandedCategories, setExpandedCategories] = useState(
    Object.keys(NODE_CATEGORIES).reduce((acc, key) => ({ ...acc, [key]: true }), {})
  );

  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const filteredNodes = search 
    ? ALL_NODES.filter(n => 
        n.label.toLowerCase().includes(search.toLowerCase()) ||
        n.description.toLowerCase().includes(search.toLowerCase())
      )
    : null;

  const handleDragStart = (e, node, category) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: node.type,
      label: node.label,
      category,
      isNode: true
    }));
    e.dataTransfer.effectAllowed = 'copy';
    onDragStart?.(node);
  };

  if (collapsed) {
    return (
      <div className="w-12 bg-surface border-r border-borderSubtle flex flex-col items-center py-3 gap-2">
        <button 
          onClick={() => setActiveTab('nodes')}
          className={cn(
            "p-2 rounded-lg transition-colors",
            activeTab === 'nodes' ? "bg-primary/20 text-primary" : "text-textSecondary hover:bg-surfaceAlt"
          )}
          title="Nodes"
        >
          <Layers className="w-5 h-5" />
        </button>
        <button 
          onClick={() => setActiveTab('notes')}
          className={cn(
            "p-2 rounded-lg transition-colors",
            activeTab === 'notes' ? "bg-primary/20 text-primary" : "text-textSecondary hover:bg-surfaceAlt"
          )}
          title="Notes"
        >
          <FileText className="w-5 h-5" />
        </button>
        <div className="flex-1" />
        {Object.entries(NODE_CATEGORIES).slice(0, 6).map(([key, cat]) => {
          const Icon = cat.icon;
          return (
            <div 
              key={key}
              className={cn("p-1.5 rounded-lg", `bg-${cat.color}-500/10`)}
              title={cat.label}
            >
              <Icon className={cn("w-4 h-4", `text-${cat.color}-400`)} />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-72 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
        <TabsList className="grid grid-cols-2 m-3 p-1 bg-gray-800/80 border border-gray-700 rounded-xl">
          <TabsTrigger 
            value="nodes" 
            className="text-sm font-medium rounded-lg py-2 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-gray-400 data-[state=inactive]:hover:text-white transition-all"
          >
            <Layers className="w-4 h-4 mr-1.5" />
            Nodes
          </TabsTrigger>
          <TabsTrigger 
            value="notes" 
            className="text-sm font-medium rounded-lg py-2 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-gray-400 data-[state=inactive]:hover:text-white transition-all"
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Notes
          </TabsTrigger>
        </TabsList>

        {/* Nodes Tab */}
        <TabsContent value="nodes" className="flex-1 flex flex-col m-0 overflow-hidden">
          {/* Search */}
          <div className="p-3 border-b border-gray-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Search nodes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-gray-800 border-gray-700 h-10 text-sm text-white placeholder:text-gray-500 rounded-xl"
              />
            </div>
          </div>

          {/* Node list */}
          <div className="flex-1 overflow-y-auto p-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
            {/* Search results */}
            {filteredNodes ? (
              <div className="space-y-1">
                {filteredNodes.length === 0 ? (
                  <p className="text-sm text-textSecondary text-center py-4">No nodes found</p>
                ) : (
                  filteredNodes.map(node => (
                    <NodeItem 
                      key={node.type} 
                      node={node} 
                      category={node.category}
                      color={node.categoryColor}
                      onDragStart={handleDragStart}
                    />
                  ))
                )}
              </div>
            ) : (
              /* Categories */
              <div className="space-y-1">
                {Object.entries(NODE_CATEGORIES).map(([catKey, category]) => (
                  <div key={catKey}>
                    {/* Category header */}
                    <button
                      onClick={() => toggleCategory(catKey)}
                      className="w-full flex items-center gap-2 p-2.5 rounded-xl hover:bg-gray-800/50 transition-colors"
                    >
                      <category.icon className={cn("w-4 h-4", ITEM_COLORS[category.color]?.text || 'text-gray-400')} />
                      <span className="flex-1 text-left text-sm font-semibold text-white">
                        {category.label}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full mr-1">{category.nodes.length}</span>
                      {expandedCategories[catKey] ? (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-500" />
                      )}
                    </button>

                    {/* Category nodes */}
                    <AnimatePresence>
                      {expandedCategories[catKey] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden"
                        >
                          <div className="pl-2 space-y-0.5 py-1">
                            {category.nodes.map(node => (
                              <NodeItem 
                                key={node.type} 
                                node={node} 
                                category={catKey}
                                color={category.color}
                                onDragStart={handleDragStart}
                              />
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer tip */}
          <div className="p-2 border-t border-borderSubtle">
            <p className="text-xs text-textSecondary text-center">
              Drag nodes to canvas
            </p>
          </div>
        </TabsContent>

        {/* Notes Tab */}
        <TabsContent value="notes" className="flex-1 m-0 overflow-hidden">
          <div className="h-full flex flex-col p-3">
            <p className="text-xs text-gray-500 text-center py-4">
              Use o Planner integrado para gerenciar notas
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Color map for node items
const ITEM_COLORS = {
  emerald: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', text: 'text-emerald-400' },
  blue: { bg: 'bg-blue-500/20', border: 'border-blue-500/30', text: 'text-blue-400' },
  violet: { bg: 'bg-violet-500/20', border: 'border-violet-500/30', text: 'text-violet-400' },
  cyan: { bg: 'bg-cyan-500/20', border: 'border-cyan-500/30', text: 'text-cyan-400' },
  pink: { bg: 'bg-pink-500/20', border: 'border-pink-500/30', text: 'text-pink-400' },
  amber: { bg: 'bg-amber-500/20', border: 'border-amber-500/30', text: 'text-amber-400' },
  red: { bg: 'bg-red-500/20', border: 'border-red-500/30', text: 'text-red-400' },
  slate: { bg: 'bg-slate-500/20', border: 'border-slate-500/30', text: 'text-slate-400' },
  gray: { bg: 'bg-gray-500/20', border: 'border-gray-500/30', text: 'text-gray-400' },
};

// Individual node item (draggable) with tooltip
function NodeItem({ node, category, color = "gray", onDragStart }) {
  const Icon = node.icon;
  const colors = ITEM_COLORS[color] || ITEM_COLORS.gray;
  
  // Friendly descriptions in Portuguese
  const friendlyDescriptions = {
    start: "Onde tudo começa",
    schedule: "Roda automaticamente",
    webhook_trigger: "Recebe dados externos",
    event_trigger: "Quando algo acontece",
    note: "Suas anotações",
    text_input: "Coletar texto",
    file_input: "Enviar arquivos",
    form: "Formulário completo",
    llm: "IA escreve pra você",
    image_gen: "IA cria imagens",
    analyzer: "IA analisa dados",
    summarizer: "IA resume textos",
    translator: "IA traduz idiomas",
    condition: "Se isso, faça aquilo",
    switch: "Múltiplas opções",
    loop: "Repetir para cada",
    merge: "Juntar caminhos",
    delay: "Esperar um tempo",
    stop: "Parar aqui",
    store_item: "Criar produto",
    airdrop: "Distribuir prêmios",
    nft: "Criar NFT",
    community_post: "Publicar post",
    event: "Agendar evento",
    booking: "Criar reserva",
    transaction: "Mover JestCoin",
    user_get: "Buscar usuário",
    user_update: "Atualizar perfil",
    user_notify: "Enviar notificação",
    user_reward: "Dar recompensa",
    user_check: "Verificar permissão",
    admin_config: "Mudar configuração",
    admin_nav: "Editar menu",
    admin_theme: "Mudar cores",
    admin_module: "Ligar/desligar",
    admin_analytics: "Ver estatísticas",
    admin_broadcast: "Mensagem em massa",
    email: "Enviar email",
    notification: "Push notification",
    webhook: "Enviar para API",
    api_call: "Chamar API REST",
    google_calendar: "Google Agenda",
    social_share: "Postar em redes",
    code: "Código avançado",
    transform: "Transformar dados",
    validate: "Verificar dados",
    log: "Debug/registro",
    error: "Parar com erro",
  };
  
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, node, category)}
      className={cn(
        "flex items-center gap-2.5 p-2.5 rounded-xl cursor-grab active:cursor-grabbing",
        "border transition-all duration-200",
        "bg-gray-800/50 hover:bg-gray-700/50",
        "border-gray-700/50 hover:border-gray-600",
        "group hover:shadow-lg hover:shadow-black/20"
      )}
      title={`${node.label}: ${friendlyDescriptions[node.type] || node.description}`}
    >
      <GripVertical className="w-3 h-3 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
      <div className={cn(
        "p-2 rounded-lg flex-shrink-0 border",
        colors.bg, colors.border
      )}>
        <Icon className={cn("w-4 h-4", colors.text)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{node.label}</p>
        <p className="text-[10px] text-gray-500 truncate">{friendlyDescriptions[node.type] || node.description}</p>
      </div>
    </div>
  );
}

export { NODE_CATEGORIES, ALL_NODES };