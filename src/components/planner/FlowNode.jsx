import React, { memo } from 'react';
import { motion } from "framer-motion";
import ReactMarkdown from 'react-markdown';
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Loader2, CheckCircle2, AlertCircle, X, GripHorizontal, Users,
  Brain, Wand2, Filter, Merge, Timer, Code, Mail, Bell, Webhook,
  Type, Image, Settings, Shield, BarChart3, Palette, Navigation,
  Layers, Globe, Ticket, Coins, Trophy, Radio, FileUp, Link2,
  Repeat, GitBranch, PlayCircle, PauseCircle, Clock, Share2, AlertTriangle
} from "lucide-react";
import { validateNode } from './NodeValidation';
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Complete node configuration
const NODE_CONFIG = {
  // Triggers
  start: { icon: PlayCircle, label: "Start", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },
  schedule: { icon: Clock, label: "Schedule", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },
  webhook_trigger: { icon: Webhook, label: "Webhook Trigger", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },
  event_trigger: { icon: Radio, label: "Event Trigger", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },

  // Inputs
  note: { icon: FileText, label: "Note", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  text_input: { icon: Type, label: "Text Input", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  file_input: { icon: FileUp, label: "File Upload", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  form: { icon: Layers, label: "Form", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  
  // AI
  llm: { icon: Bot, label: "LLM Prompt", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  image_gen: { icon: Wand2, label: "Image Gen", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  analyzer: { icon: Brain, label: "Analyzer", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  summarizer: { icon: FileText, label: "Summarizer", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  translator: { icon: Globe, label: "Translator", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  
  // Logic
  condition: { icon: Filter, label: "Condition", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40", hasMultipleOutputs: true },
  switch: { icon: GitBranch, label: "Switch", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40" },
  loop: { icon: Repeat, label: "Loop", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40" },
  merge: { icon: Merge, label: "Merge", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40", hasMultipleInputs: true },
  delay: { icon: Timer, label: "Delay", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40" },
  stop: { icon: PauseCircle, label: "Stop", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40" },
  
  // Jestfly Entities
  store_item: { icon: Store, label: "Store Item", color: "pink", bgColor: "bg-pink-500/15", borderColor: "border-pink-500/40" },
  airdrop: { icon: Gift, label: "Airdrop", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  nft: { icon: Sparkles, label: "NFT/Token", color: "purple", bgColor: "bg-purple-500/15", borderColor: "border-purple-500/40" },
  community_post: { icon: Megaphone, label: "Post", color: "orange", bgColor: "bg-orange-500/15", borderColor: "border-orange-500/40" },
  event: { icon: Calendar, label: "Event", color: "teal", bgColor: "bg-teal-500/15", borderColor: "border-teal-500/40" },
  booking: { icon: Ticket, label: "Booking", color: "indigo", bgColor: "bg-indigo-500/15", borderColor: "border-indigo-500/40" },
  transaction: { icon: Coins, label: "Transaction", color: "yellow", bgColor: "bg-yellow-500/15", borderColor: "border-yellow-500/40" },
  
  // Users
  user_get: { icon: Users, label: "Get User", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  user_update: { icon: Users, label: "Update User", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  user_notify: { icon: Bell, label: "Notify User", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  user_reward: { icon: Trophy, label: "Reward User", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  user_check: { icon: Shield, label: "Check User", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  
  // Admin
  admin_config: { icon: Settings, label: "Config", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  admin_nav: { icon: Navigation, label: "Navigation", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  admin_theme: { icon: Palette, label: "Theme", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  admin_module: { icon: Layers, label: "Modules", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  admin_analytics: { icon: BarChart3, label: "Analytics", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  admin_broadcast: { icon: Radio, label: "Broadcast", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  
  // Integrations
  email: { icon: Mail, label: "Email", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  notification: { icon: Bell, label: "Push Notify", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  webhook: { icon: Webhook, label: "Webhook", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  api_call: { icon: Globe, label: "API Call", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  google_calendar: { icon: Calendar, label: "Google Calendar", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  social_share: { icon: Share2, label: "Social Share", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  
  // Utilities
  code: { icon: Code, label: "Code", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
  transform: { icon: Zap, label: "Transform", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
  validate: { icon: CheckCircle2, label: "Validate", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
  log: { icon: FileText, label: "Log", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
  error: { icon: AlertCircle, label: "Error", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
};

// Handle for connections
function Handle({ position, type, onMouseDown }) {
  const isLeft = position === 'left';
  let positionStyles = isLeft 
    ? { left: -6, top: '50%', transform: 'translateY(-50%)' }
    : { right: -6, top: '50%', transform: 'translateY(-50%)' };

  return (
    <div
      className={cn(
        "absolute z-20 w-3 h-3 rounded-full transition-all cursor-crosshair",
        "border-2",
        type === 'input' 
          ? "bg-surface border-slate-400 hover:border-primary hover:bg-primary/20" 
          : "bg-primary border-primary hover:scale-125"
      )}
      style={positionStyles}
      onMouseDown={onMouseDown}
    />
  );
}

// Color map for node colors
const COLOR_MAP = {
  emerald: { bg: '#10b98120', border: '#10b98150', text: '#34d399', gradient: 'from-emerald-500/20 to-emerald-600/10' },
  blue: { bg: '#3b82f620', border: '#3b82f650', text: '#60a5fa', gradient: 'from-blue-500/20 to-blue-600/10' },
  violet: { bg: '#8b5cf620', border: '#8b5cf650', text: '#a78bfa', gradient: 'from-violet-500/20 to-violet-600/10' },
  cyan: { bg: '#06b6d420', border: '#06b6d450', text: '#22d3ee', gradient: 'from-cyan-500/20 to-cyan-600/10' },
  pink: { bg: '#ec489920', border: '#ec489950', text: '#f472b6', gradient: 'from-pink-500/20 to-pink-600/10' },
  amber: { bg: '#f59e0b20', border: '#f59e0b50', text: '#fbbf24', gradient: 'from-amber-500/20 to-amber-600/10' },
  purple: { bg: '#a855f720', border: '#a855f750', text: '#c084fc', gradient: 'from-purple-500/20 to-purple-600/10' },
  orange: { bg: '#f9731620', border: '#f9731650', text: '#fb923c', gradient: 'from-orange-500/20 to-orange-600/10' },
  teal: { bg: '#14b8a620', border: '#14b8a650', text: '#2dd4bf', gradient: 'from-teal-500/20 to-teal-600/10' },
  indigo: { bg: '#6366f120', border: '#6366f150', text: '#818cf8', gradient: 'from-indigo-500/20 to-indigo-600/10' },
  yellow: { bg: '#eab30820', border: '#eab30850', text: '#facc15', gradient: 'from-yellow-500/20 to-yellow-600/10' },
  red: { bg: '#ef444420', border: '#ef444450', text: '#f87171', gradient: 'from-red-500/20 to-red-600/10' },
  slate: { bg: '#64748b20', border: '#64748b50', text: '#94a3b8', gradient: 'from-slate-500/20 to-slate-600/10' },
  gray: { bg: '#6b728020', border: '#6b728050', text: '#9ca3af', gradient: 'from-gray-500/20 to-gray-600/10' },
};

// Main FlowNode component with rich previews
const FlowNode = memo(function FlowNode({ 
  node, 
  isSelected, 
  onSelect, 
  onDragStart,
  onConnectionStart,
  executionStatus,
  onDelete
}) {
  const config = NODE_CONFIG[node.type] || NODE_CONFIG.note;
  const Icon = config.icon;
  const colors = COLOR_MAP[config.color] || COLOR_MAP.blue;
  const data = node.data || {};
  
  // Validate node
  const validation = validateNode(node);
  const hasErrors = !validation.valid;
  const hasWarnings = validation.warnings?.length > 0;

  const statusStyles = {
    running: "ring-2 ring-amber-400 animate-pulse shadow-xl shadow-amber-500/30",
    success: "ring-2 ring-emerald-400 shadow-xl shadow-emerald-500/30",
    error: "ring-2 ring-red-400 shadow-xl shadow-red-500/30"
  };

  // Check if node has meaningful content to show
  const hasImage = data.image_url;
  const hasContent = data.content || data.prompt || data.description || data.body || data.message;
  const hasConfig = data.price !== undefined || data.reward_amount !== undefined || data.condition || 
                    data.to || data.event_title || data.config_key || data.user_target;

  // Render preview content based on node type
  const renderPreview = () => {
    // Image preview (for image_gen, nft, store_item, etc)
    if (hasImage) {
      return (
        <div className="relative w-full h-24 rounded-lg overflow-hidden mb-2">
          <img src={data.image_url} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
      );
    }

    // Text/content preview
    if (node.type === 'note' && data.content) {
      const text = data.content.replace(/<[^>]*>/g, '').slice(0, 120);
      return (
        <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 mb-2">
          <p className="text-[11px] text-blue-200 line-clamp-3 leading-relaxed">{text}</p>
        </div>
      );
    }

    if (node.type === 'text_input' && data.placeholder) {
      return (
        <div className="p-2 rounded-lg bg-gray-800 border border-gray-700 mb-2">
          <p className="text-[11px] text-gray-400 italic">{data.placeholder}</p>
        </div>
      );
    }

    if ((node.type === 'llm' || node.type === 'analyzer' || node.type === 'summarizer') && data.prompt) {
      return (
        <div className="p-2 rounded-lg bg-violet-500/10 border border-violet-500/20 mb-2">
          <p className="text-[11px] text-violet-300 line-clamp-2 italic">"{data.prompt.slice(0, 80)}..."</p>
        </div>
      );
    }

    if (node.type === 'email') {
      return (
        <div className="space-y-1 mb-2">
          {data.to && <div className="flex items-center gap-1 text-[10px]"><span className="text-gray-500">To:</span><span className="text-white truncate">{data.to}</span></div>}
          {data.subject && <div className="flex items-center gap-1 text-[10px]"><span className="text-gray-500">Subject:</span><span className="text-white truncate">{data.subject}</span></div>}
          {data.body && <p className="text-[10px] text-gray-400 line-clamp-2 mt-1">{data.body.slice(0, 60)}...</p>}
        </div>
      );
    }

    if (node.type === 'user_notify') {
      return (
        <div className="space-y-1 mb-2">
          {data.user_target && <div className="flex items-center gap-1 text-[10px]"><span className="text-gray-500">To:</span><span className="text-amber-300 truncate">{data.user_target}</span></div>}
          {data.message && <p className="text-[10px] text-gray-400 line-clamp-2">{data.message.slice(0, 60)}...</p>}
          {data.channel && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">{data.channel}</span>}
        </div>
      );
    }

    if (node.type === 'community_post' && data.content) {
      return (
        <div className="p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 mb-2">
          <p className="text-[11px] text-orange-200 line-clamp-2">{data.content.slice(0, 80)}</p>
          {data.post_type && <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 mt-1 inline-block">{data.post_type}</span>}
        </div>
      );
    }

    if (node.type === 'google_calendar' || node.type === 'event') {
      return (
        <div className="space-y-1 mb-2">
          {data.event_title && <p className="text-[11px] text-teal-300 font-medium">{data.event_title}</p>}
          {data.event_datetime && <p className="text-[10px] text-gray-400">📅 {new Date(data.event_datetime).toLocaleString()}</p>}
          {data.calendar_action && <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300">{data.calendar_action}</span>}
        </div>
      );
    }

    if (node.type === 'schedule') {
      return (
        <div className="space-y-1 mb-2">
          {data.cron && <p className="text-[11px] text-emerald-300 font-mono">{data.cron}</p>}
          {data.interval && <p className="text-[10px] text-gray-400">Every {data.interval}</p>}
        </div>
      );
    }

    if (node.type === 'webhook' || node.type === 'webhook_trigger') {
      return (
        <div className="space-y-1 mb-2">
          {data.url && <p className="text-[10px] text-slate-300 font-mono truncate">{data.url}</p>}
          <div className="flex gap-1">
            {data.method && <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-300">{data.method}</span>}
            {data.auth_type && data.auth_type !== 'none' && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">🔑 {data.auth_type}</span>}
          </div>
        </div>
      );
    }

    if (node.type === 'api_call') {
      return (
        <div className="space-y-1 mb-2">
          {data.url && <p className="text-[10px] text-slate-300 font-mono truncate">{data.url}</p>}
          <div className="flex gap-1 flex-wrap">
            {data.method && <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">{data.method}</span>}
            {data.auth_type && data.auth_type !== 'none' && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">🔑</span>}
            {data.response_path && <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">→ {data.response_path}</span>}
          </div>
        </div>
      );
    }

    if (node.type === 'condition') {
      return (
        <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 mb-2">
          <code className="text-[11px] text-cyan-300 font-mono">{data.condition || 'if (condition)'}</code>
        </div>
      );
    }

    if (node.type === 'code') {
      return (
        <div className="p-2 rounded-lg bg-gray-800 border border-gray-700 mb-2">
          <pre className="text-[10px] text-gray-300 font-mono line-clamp-3 overflow-hidden">{data.code?.slice(0, 80) || '// code'}</pre>
        </div>
      );
    }

    if (node.type === 'admin_config') {
      return (
        <div className="space-y-1 mb-2">
          {data.config_key && <p className="text-[11px] text-red-300 font-mono">{data.config_key}</p>}
          {data.config_value && <p className="text-[10px] text-gray-400 truncate">{data.config_value.slice(0, 40)}</p>}
        </div>
      );
    }

    return null;
  };

  // Render metadata badges
  const renderBadges = () => {
    const badges = [];

    if (data.price !== undefined) badges.push({ label: `💰 ${data.price} JC`, color: 'pink' });
    if (data.reward_amount !== undefined) badges.push({ label: `🎁 ${data.reward_amount} ${data.reward_type || ''}`, color: 'emerald' });
    if (data.rarity) badges.push({ label: `✨ ${data.rarity}`, color: 'purple' });
    if (data.item_type) badges.push({ label: data.item_type, color: 'pink' });
    if (data.token_type) badges.push({ label: data.token_type, color: 'purple' });
    if (data.total_editions) badges.push({ label: `#${data.total_editions} editions`, color: 'purple' });
    if (data.duration_minutes) badges.push({ label: `${data.duration_minutes}min`, color: 'teal' });
    if (data.temperature !== undefined) badges.push({ label: `temp: ${data.temperature}`, color: 'violet' });

    if (badges.length === 0) return null;

    return (
      <div className="flex flex-wrap gap-1 mb-2">
        {badges.slice(0, 4).map((badge, i) => (
          <span 
            key={i}
            className="px-1.5 py-0.5 rounded-full text-[9px] font-medium"
            style={{ 
              background: COLOR_MAP[badge.color]?.bg || colors.bg, 
              color: COLOR_MAP[badge.color]?.text || colors.text,
              border: `1px solid ${COLOR_MAP[badge.color]?.border || colors.border}`
            }}
          >
            {badge.label}
          </span>
        ))}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="absolute select-none"
      style={{
        left: node.x,
        top: node.y,
        width: hasImage ? 260 : 240,
        zIndex: isSelected ? 100 : 10,
      }}
    >
      {/* Validation Badge */}
      {hasErrors && (
        <div className="absolute -top-2 -left-2 z-30" title={validation.errors[0]?.message}>
          <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center shadow-lg animate-pulse">
            <AlertTriangle className="w-3 h-3 text-white" />
          </div>
        </div>
      )}
      {!hasErrors && hasWarnings && (
        <div className="absolute -top-2 -left-2 z-30" title={validation.warnings[0]?.message}>
          <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
            <AlertCircle className="w-3 h-3 text-white" />
          </div>
        </div>
      )}

      {/* Input handle */}
      <div 
        className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 group"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w-4 h-4 rounded-full bg-gray-800 border-2 border-gray-500 group-hover:border-primary group-hover:bg-primary/30 transition-all cursor-crosshair shadow-lg" />
      </div>

      {/* Node card */}
      <div
        className={cn(
          "rounded-2xl overflow-hidden transition-all duration-200 cursor-move",
          "bg-gray-900/95 backdrop-blur-xl border-2",
          isSelected ? "border-primary shadow-2xl shadow-primary/30" : "border-gray-700/50 hover:border-gray-600",
          executionStatus?.status && statusStyles[executionStatus.status]
        )}
        onMouseDown={(e) => { e.stopPropagation(); onSelect(node.id); onDragStart(e, node.id); }}
      >
        {/* Header */}
        <div className="relative px-3 py-2.5 bg-gradient-to-r" style={{ background: `linear-gradient(135deg, ${colors.bg}, transparent)`, borderBottom: `1px solid ${colors.border}` }}>
          <div className="flex items-center gap-2.5">
            {hasImage ? (
              <div className="w-8 h-8 rounded-lg bg-cover bg-center border shadow-md" style={{ backgroundImage: `url(${data.image_url})`, borderColor: colors.border }} />
            ) : (
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-md" style={{ background: colors.bg, border: `1px solid ${colors.border}` }}>
                <Icon className="w-4 h-4" style={{ color: colors.text }} />
              </div>
            )}
            
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-white truncate text-sm">{data.title || config.label}</p>
              <p className="text-[9px] uppercase tracking-wider opacity-60" style={{ color: colors.text }}>{config.label}</p>
            </div>

            <div className="flex items-center gap-1">
              {executionStatus?.status === 'running' && <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />}
              {executionStatus?.status === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              {executionStatus?.status === 'error' && <AlertCircle className="w-3.5 h-3.5 text-red-400" />}
              {isSelected && (
                <button className="p-0.5 rounded hover:bg-red-500/30" onClick={(e) => { e.stopPropagation(); onDelete?.(node.id); }}>
                  <X className="w-3 h-3 text-red-400" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Body with preview */}
        <div className="px-3 py-2">
          {renderPreview()}
          {renderBadges()}
          
          {/* Execution result */}
          {executionStatus?.result && (
            <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 mt-1">
              <p className="text-[10px] text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {executionStatus.result.entity ? `Created ${executionStatus.result.entity}` : 'Done'}
              </p>
            </div>
          )}

          {/* Show hint if no content configured */}
          {!hasContent && !hasConfig && !hasImage && (
            <p className="text-[10px] text-gray-600 italic">Click to configure...</p>
          )}
        </div>
      </div>

      {/* Output handles */}
      {config.hasMultipleOutputs ? (
        <>
          <div className="absolute -right-2 top-[35%] -translate-y-1/2 z-20">
            <div className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-emerald-400 hover:scale-125 cursor-crosshair transition-transform shadow-lg"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'true')} title="True" />
          </div>
          <div className="absolute -right-2 top-[65%] -translate-y-1/2 z-20">
            <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-red-400 hover:scale-125 cursor-crosshair transition-transform shadow-lg"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'false')} title="False" />
          </div>
        </>
      ) : (
        <div className="absolute -right-2 top-1/2 -translate-y-1/2 z-20" onMouseDown={(e) => { e.stopPropagation(); onConnectionStart?.(e, node.id, 'output'); }}>
          <div className="w-4 h-4 rounded-full border-2 hover:scale-125 cursor-crosshair transition-transform shadow-lg" style={{ background: colors.text, borderColor: colors.text }} />
        </div>
      )}

    </motion.div>
  );
});

export default FlowNode;
export { NODE_CONFIG };