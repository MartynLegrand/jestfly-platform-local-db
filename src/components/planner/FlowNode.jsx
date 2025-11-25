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

  const statusStyles = {
    running: "ring-2 ring-amber-400/50 animate-pulse shadow-lg shadow-amber-500/20",
    success: "ring-2 ring-emerald-400/50 shadow-lg shadow-emerald-500/20",
    error: "ring-2 ring-red-400/50 shadow-lg shadow-red-500/20"
  };

  // Render note content as markdown
  const renderNoteContent = () => {
    if (node.type !== 'note' || !node.data?.content) return null;
    
    // Strip HTML and render as styled markdown preview
    const content = node.data.content.replace(/<[^>]*>/g, '');
    if (!content) return null;

    return (
      <div className="prose prose-invert prose-xs max-w-none text-textSecondary line-clamp-4 text-[11px] leading-relaxed">
        <ReactMarkdown>{content.slice(0, 200)}</ReactMarkdown>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute select-none w-[220px]"
      style={{
        left: node.x,
        top: node.y,
        zIndex: isSelected ? 100 : 10,
      }}
    >
      {/* Input handle */}
      <Handle position="left" type="input" onMouseDown={(e) => e.stopPropagation()} />

      {/* Node body */}
      <div
        className={cn(
          "rounded-xl border backdrop-blur-sm transition-all cursor-move overflow-hidden",
          config.bgColor,
          isSelected ? "border-primary shadow-lg shadow-primary/20" : config.borderColor,
          executionStatus?.status && statusStyles[executionStatus.status]
        )}
        onMouseDown={(e) => {
          e.stopPropagation();
          onSelect(node.id);
          onDragStart(e, node.id);
        }}
      >
        {/* Header */}
        <div className={cn("flex items-center gap-2 px-3 py-2 border-b", config.borderColor)}>
          <GripHorizontal className="w-3 h-3 text-textSecondary opacity-50" />
          <div className={cn("p-1 rounded", config.bgColor)}>
            <Icon className={cn("w-4 h-4", `text-${config.color}-400`)} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-textPrimary truncate">
              {node.data?.title || config.label}
            </p>
          </div>
          
          {executionStatus && (
            <div className="flex-shrink-0">
              {executionStatus.status === 'running' && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
              {executionStatus.status === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              {executionStatus.status === 'error' && <AlertCircle className="w-4 h-4 text-red-400" />}
            </div>
          )}
          
          {isSelected && (
            <button 
              className="p-0.5 rounded hover:bg-red-500/20 transition-colors"
              onClick={(e) => { e.stopPropagation(); onDelete?.(node.id); }}
            >
              <X className="w-3 h-3 text-red-400" />
            </button>
          )}
        </div>

        {/* Body content */}
        <div className="px-3 py-2 space-y-1.5 min-h-[40px]">
          {/* Note with markdown */}
          {node.type === 'note' && node.data?.content && (
            <div className="p-2 rounded bg-blue-500/10 border border-blue-500/20 max-h-24 overflow-hidden">
              {renderNoteContent()}
            </div>
          )}

          {/* LLM prompt preview */}
          {node.data?.prompt && (
            <div className="p-2 rounded bg-violet-500/10 border border-violet-500/20">
              <p className="text-xs text-violet-300 line-clamp-2 italic">
                {node.data.prompt.slice(0, 80)}...
              </p>
            </div>
          )}
          
          {/* Price */}
          {node.data?.price !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-textSecondary">Price</span>
              <JBadge variant="outline" size="sm">{node.data.price} JC</JBadge>
            </div>
          )}
          
          {/* Reward */}
          {node.data?.reward_amount !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-textSecondary">Reward</span>
              <JBadge variant="success" size="sm">{node.data.reward_amount} {node.data.reward_type}</JBadge>
            </div>
          )}

          {/* Condition */}
          {node.data?.condition && (
            <div className="p-1.5 rounded bg-cyan-500/10 border border-cyan-500/20">
              <code className="text-xs text-cyan-300">{node.data.condition}</code>
            </div>
          )}

          {/* Execution result */}
          {executionStatus?.result?.created && (
            <div className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs text-emerald-400">✓ Created {executionStatus.result.entity}</p>
            </div>
          )}
          
          {executionStatus?.result?.output && (
            <div className="p-1.5 rounded bg-violet-500/10 border border-violet-500/20">
              <p className="text-xs text-violet-300 line-clamp-2">
                {typeof executionStatus.result.output === 'string' ? executionStatus.result.output.slice(0, 80) : 'Output generated'}
              </p>
            </div>
          )}
        </div>

        {/* Type label */}
        <div className="px-3 py-1.5 border-t border-borderSubtle/50 bg-black/20">
          <p className="text-[10px] text-textSecondary uppercase tracking-wider">{config.label}</p>
        </div>
      </div>

      {/* Output handle(s) */}
      {config.hasMultipleOutputs ? (
        <>
          <div className="absolute -right-1.5 top-[35%] -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-500 border-2 border-emerald-500 hover:scale-125 cursor-crosshair z-20"
            onMouseDown={(e) => onConnectionStart?.(e, node.id, 'true')} title="True" />
          <div className="absolute -right-1.5 top-[65%] -translate-y-1/2 w-3 h-3 rounded-full bg-red-500 border-2 border-red-500 hover:scale-125 cursor-crosshair z-20"
            onMouseDown={(e) => onConnectionStart?.(e, node.id, 'false')} title="False" />
        </>
      ) : (
        <Handle 
          position="right" 
          type="output" 
          onMouseDown={(e) => { e.stopPropagation(); onConnectionStart?.(e, node.id, 'output'); }} 
        />
      )}
    </motion.div>
  );
});

export default FlowNode;
export { NODE_CONFIG };