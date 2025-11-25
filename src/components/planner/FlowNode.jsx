import React, { memo } from 'react';
import { motion } from "framer-motion";
import ReactMarkdown from 'react-markdown';
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Loader2, CheckCircle2, AlertCircle, X, GripHorizontal, Users,
  Brain, Wand2, Filter, Merge, Timer, Code, Mail, Bell, Webhook,
  Type, Image, Settings, Shield, BarChart3, Palette, Navigation,
  Layers, Globe, Ticket, Coins, Trophy, Radio, FileUp, Link2,
  Repeat, GitBranch, PlayCircle, PauseCircle, Clock, Share2
} from "lucide-react";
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

// Main FlowNode component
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

  const statusStyles = {
    running: "ring-2 ring-amber-400 animate-pulse shadow-xl shadow-amber-500/30",
    success: "ring-2 ring-emerald-400 shadow-xl shadow-emerald-500/30",
    error: "ring-2 ring-red-400 shadow-xl shadow-red-500/30"
  };

  // Render note content as markdown
  const renderNoteContent = () => {
    if (node.type !== 'note' || !node.data?.content) return null;
    const content = node.data.content.replace(/<[^>]*>/g, '');
    if (!content) return null;
    return (
      <div className="text-[11px] text-white/70 leading-relaxed line-clamp-3">
        <ReactMarkdown>{content.slice(0, 150)}</ReactMarkdown>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="absolute select-none w-[240px]"
      style={{
        left: node.x,
        top: node.y,
        zIndex: isSelected ? 100 : 10,
      }}
    >
      {/* Input handle with glow */}
      <div 
        className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 group"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w-4 h-4 rounded-full bg-gray-800 border-2 border-gray-500 group-hover:border-primary group-hover:bg-primary/30 transition-all cursor-crosshair shadow-lg" />
        <div className="absolute inset-0 rounded-full bg-primary/30 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Node card with dotted pattern */}
      <div
        className={cn(
          "rounded-2xl overflow-hidden transition-all duration-200 cursor-move",
          "bg-gray-900/95 backdrop-blur-xl",
          "border-2",
          isSelected ? "border-primary shadow-2xl shadow-primary/30" : "border-gray-700/50 hover:border-gray-600",
          executionStatus?.status && statusStyles[executionStatus.status]
        )}
        style={{
          boxShadow: isSelected 
            ? `0 0 40px ${colors.bg}, 0 20px 40px rgba(0,0,0,0.3)` 
            : '0 10px 30px rgba(0,0,0,0.3)'
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
          onSelect(node.id);
          onDragStart(e, node.id);
        }}
      >
        {/* Dotted pattern overlay */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage: `radial-gradient(${colors.text}40 1px, transparent 1px)`,
            backgroundSize: '8px 8px'
          }}
        />

        {/* Gradient header */}
        <div 
          className={cn("relative px-4 py-3 bg-gradient-to-r", colors.gradient)}
          style={{ borderBottom: `1px solid ${colors.border}` }}
        >
          {/* Icon with image support */}
          <div className="flex items-center gap-3">
            {node.data?.image_url ? (
              <div 
                className="w-10 h-10 rounded-xl bg-cover bg-center border-2 shadow-lg"
                style={{ 
                  backgroundImage: `url(${node.data.image_url})`,
                  borderColor: colors.border
                }}
              />
            ) : (
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{ 
                  background: `linear-gradient(135deg, ${colors.bg}, ${colors.border})`,
                  border: `2px solid ${colors.border}`
                }}
              >
                <Icon className="w-5 h-5" style={{ color: colors.text }} />
              </div>
            )}
            
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-white truncate text-sm">
                {node.data?.title || config.label}
              </p>
              <p className="text-[10px] uppercase tracking-widest" style={{ color: colors.text }}>
                {config.label}
              </p>
            </div>

            {/* Status / Delete */}
            <div className="flex items-center gap-1">
              {executionStatus?.status === 'running' && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
              {executionStatus?.status === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              {executionStatus?.status === 'error' && <AlertCircle className="w-4 h-4 text-red-400" />}
              
              {isSelected && (
                <button 
                  className="p-1 rounded-lg bg-red-500/20 hover:bg-red-500/40 transition-colors ml-1"
                  onClick={(e) => { e.stopPropagation(); onDelete?.(node.id); }}
                >
                  <X className="w-3 h-3 text-red-400" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Body content */}
        <div className="relative px-4 py-3 space-y-2">
          {/* Note with markdown */}
          {node.type === 'note' && node.data?.content && (
            <div 
              className="p-2.5 rounded-lg max-h-20 overflow-hidden"
              style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
            >
              {renderNoteContent()}
            </div>
          )}

          {/* LLM prompt preview */}
          {node.data?.prompt && (
            <div 
              className="p-2.5 rounded-lg"
              style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
            >
              <p className="text-xs italic line-clamp-2" style={{ color: colors.text }}>
                "{node.data.prompt.slice(0, 60)}..."
              </p>
            </div>
          )}
          
          {/* Metadata badges */}
          <div className="flex flex-wrap gap-1.5">
            {node.data?.price !== undefined && (
              <span 
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
              >
                💰 {node.data.price} JC
              </span>
            )}
            
            {node.data?.reward_amount !== undefined && (
              <span 
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{ background: '#10b98120', color: '#34d399', border: '1px solid #10b98150' }}
              >
                🎁 {node.data.reward_amount} {node.data.reward_type}
              </span>
            )}

            {node.data?.condition && (
              <span 
                className="px-2 py-0.5 rounded-full text-[10px] font-mono"
                style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
              >
                ⚡ {node.data.condition.slice(0, 20)}
              </span>
            )}

            {node.data?.rarity && (
              <span 
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
              >
                ✨ {node.data.rarity}
              </span>
            )}
          </div>

          {/* Execution result */}
          {executionStatus?.result?.created && (
            <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40">
              <p className="text-xs text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Created {executionStatus.result.entity}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Output handle with glow */}
      {config.hasMultipleOutputs ? (
        <>
          <div className="absolute -right-2 top-[35%] -translate-y-1/2 z-20 group">
            <div className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-emerald-400 hover:scale-125 cursor-crosshair transition-transform shadow-lg"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'true')} />
            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[9px] text-emerald-400 opacity-0 group-hover:opacity-100">TRUE</span>
          </div>
          <div className="absolute -right-2 top-[65%] -translate-y-1/2 z-20 group">
            <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-red-400 hover:scale-125 cursor-crosshair transition-transform shadow-lg"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'false')} />
            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[9px] text-red-400 opacity-0 group-hover:opacity-100">FALSE</span>
          </div>
        </>
      ) : (
        <div 
          className="absolute -right-2 top-1/2 -translate-y-1/2 z-20 group"
          onMouseDown={(e) => { e.stopPropagation(); onConnectionStart?.(e, node.id, 'output'); }}
        >
          <div 
            className="w-4 h-4 rounded-full border-2 hover:scale-125 cursor-crosshair transition-transform shadow-lg"
            style={{ background: colors.text, borderColor: colors.text }}
          />
          <div 
            className="absolute inset-0 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: colors.text }}
          />
        </div>
      )}
    </motion.div>
  );
});

export default FlowNode;
export { NODE_CONFIG };