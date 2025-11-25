import React, { memo } from 'react';
import { motion } from "framer-motion";
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Loader2, CheckCircle2, AlertCircle, X, GripHorizontal, MoreHorizontal,
  Brain, Wand2, Filter, Split, Merge, Timer, Code, Mail, Bell, Webhook,
  Type, Image
} from "lucide-react";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Node configuration by type
const NODE_CONFIG = {
  // Inputs
  note: { icon: FileText, label: "Note", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  text_input: { icon: Type, label: "Text Input", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },
  file_input: { icon: Image, label: "File Upload", color: "emerald", bgColor: "bg-emerald-500/15", borderColor: "border-emerald-500/40" },
  
  // AI
  llm: { icon: Bot, label: "LLM Prompt", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  image_gen: { icon: Wand2, label: "Image Gen", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  analyzer: { icon: Brain, label: "Analyzer", color: "violet", bgColor: "bg-violet-500/15", borderColor: "border-violet-500/40" },
  
  // Logic
  action: { icon: Zap, label: "Action", color: "cyan", bgColor: "bg-cyan-500/15", borderColor: "border-cyan-500/40" },
  condition: { icon: Filter, label: "Condition", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40", hasMultipleOutputs: true },
  loop: { icon: Timer, label: "Loop", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40" },
  merge: { icon: Merge, label: "Merge", color: "blue", bgColor: "bg-blue-500/15", borderColor: "border-blue-500/40", hasMultipleInputs: true },
  
  // Entities
  store_item: { icon: Store, label: "Store Item", color: "pink", bgColor: "bg-pink-500/15", borderColor: "border-pink-500/40" },
  airdrop: { icon: Gift, label: "Airdrop", color: "amber", bgColor: "bg-amber-500/15", borderColor: "border-amber-500/40" },
  nft: { icon: Sparkles, label: "NFT/Token", color: "purple", bgColor: "bg-purple-500/15", borderColor: "border-purple-500/40" },
  community_post: { icon: Megaphone, label: "Post", color: "orange", bgColor: "bg-orange-500/15", borderColor: "border-orange-500/40" },
  event: { icon: Calendar, label: "Event", color: "teal", bgColor: "bg-teal-500/15", borderColor: "border-teal-500/40" },
  
  // Integrations
  email: { icon: Mail, label: "Email", color: "red", bgColor: "bg-red-500/15", borderColor: "border-red-500/40" },
  notification: { icon: Bell, label: "Notification", color: "yellow", bgColor: "bg-yellow-500/15", borderColor: "border-yellow-500/40" },
  webhook: { icon: Webhook, label: "Webhook", color: "slate", bgColor: "bg-slate-500/15", borderColor: "border-slate-500/40" },
  code: { icon: Code, label: "Code", color: "gray", bgColor: "bg-gray-500/15", borderColor: "border-gray-500/40" },
};

// Handle component for connections
function Handle({ position, type, onMouseDown, connected, label }) {
  const isLeft = position === 'left';
  const isTop = position === 'top';
  const isBottom = position === 'bottom';
  
  let positionStyles = {};
  if (isLeft) positionStyles = { left: -6, top: '50%', transform: 'translateY(-50%)' };
  else if (position === 'right') positionStyles = { right: -6, top: '50%', transform: 'translateY(-50%)' };
  else if (isTop) positionStyles = { top: -6, left: '50%', transform: 'translateX(-50%)' };
  else if (isBottom) positionStyles = { bottom: -6, left: '50%', transform: 'translateX(-50%)' };

  return (
    <div
      className="absolute z-20 group/handle"
      style={positionStyles}
    >
      <div
        className={cn(
          "w-3 h-3 rounded-full transition-all cursor-crosshair",
          "border-2",
          type === 'input' 
            ? "bg-surface border-slate-400 hover:border-primary hover:bg-primary/20" 
            : "bg-primary border-primary hover:scale-125",
          connected && "ring-2 ring-primary/30"
        )}
        onMouseDown={onMouseDown}
        title={label || (type === 'input' ? 'Input' : 'Output')}
      />
      {label && (
        <span className="absolute text-[10px] text-textSecondary whitespace-nowrap opacity-0 group-hover/handle:opacity-100 transition-opacity"
          style={{ 
            [isLeft ? 'right' : 'left']: '100%', 
            [isLeft ? 'marginRight' : 'marginLeft']: '8px',
            top: '50%',
            transform: 'translateY(-50%)'
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

// Main FlowNode component
const FlowNode = memo(function FlowNode({ 
  node, 
  isSelected, 
  onSelect, 
  onDragStart,
  onConnectionStart,
  onConnectionEnd,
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

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute select-none",
        "w-[220px]"
      )}
      style={{
        left: node.x,
        top: node.y,
        zIndex: isSelected ? 100 : 10,
      }}
    >
      {/* Input handle(s) */}
      {config.hasMultipleInputs ? (
        <>
          <Handle position="left" type="input" onMouseDown={(e) => onConnectionEnd?.(e, node.id, 'input1')} />
          <div className="absolute -left-1.5 top-[35%] -translate-y-1/2">
            <div className="w-3 h-3 rounded-full bg-surface border-2 border-slate-400 hover:border-primary cursor-crosshair"
              onMouseDown={(e) => onConnectionEnd?.(e, node.id, 'input2')} 
            />
          </div>
        </>
      ) : (
        <Handle position="left" type="input" onMouseDown={(e) => onConnectionEnd?.(e, node.id, 'input')} />
      )}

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
        <div className={cn(
          "flex items-center gap-2 px-3 py-2 border-b",
          config.borderColor
        )}>
          <GripHorizontal className="w-3 h-3 text-textSecondary opacity-50" />
          <div className={cn("p-1 rounded", config.bgColor)}>
            <Icon className={cn("w-4 h-4", `text-${config.color}-400`)} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-textPrimary truncate">
              {node.data?.title || config.label}
            </p>
          </div>
          
          {/* Status indicator */}
          {executionStatus && (
            <div className="flex-shrink-0">
              {executionStatus.status === 'running' && (
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
              )}
              {executionStatus.status === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              {executionStatus.status === 'error' && (
                <AlertCircle className="w-4 h-4 text-red-400" />
              )}
            </div>
          )}
          
          {/* Delete button on hover */}
          {isSelected && (
            <button 
              className="p-0.5 rounded hover:bg-red-500/20 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.(node.id);
              }}
            >
              <X className="w-3 h-3 text-red-400" />
            </button>
          )}
        </div>

        {/* Body content */}
        <div className="px-3 py-2 space-y-1.5">
          {/* Preview based on type */}
          {node.data?.content && (
            <p className="text-xs text-textSecondary line-clamp-2">
              {node.data.content.replace(/<[^>]*>/g, '').slice(0, 100)}
            </p>
          )}
          
          {node.data?.prompt && (
            <div className="p-2 rounded bg-violet-500/10 border border-violet-500/20">
              <p className="text-xs text-violet-300 line-clamp-2 italic">
                {node.data.prompt.slice(0, 80)}...
              </p>
            </div>
          )}
          
          {node.data?.price !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-textSecondary">Price</span>
              <JBadge variant="outline" size="sm">{node.data.price} JC</JBadge>
            </div>
          )}
          
          {node.data?.reward_amount !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-textSecondary">Reward</span>
              <JBadge variant="success" size="sm">{node.data.reward_amount} {node.data.reward_type}</JBadge>
            </div>
          )}

          {node.data?.action_type && (
            <JBadge variant="info" size="sm">{node.data.action_type}</JBadge>
          )}

          {/* Execution result */}
          {executionStatus?.result?.created && (
            <div className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs text-emerald-400">
                ✓ Created {executionStatus.result.entity}
              </p>
            </div>
          )}
          
          {executionStatus?.result?.output && (
            <div className="p-1.5 rounded bg-violet-500/10 border border-violet-500/20">
              <p className="text-xs text-violet-300 line-clamp-2">
                {typeof executionStatus.result.output === 'string' 
                  ? executionStatus.result.output.slice(0, 100) 
                  : 'Output generated'}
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
          <div className="absolute -right-1.5 top-[35%] -translate-y-1/2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-emerald-500 hover:scale-125 cursor-crosshair"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'true')} 
              title="True"
            />
          </div>
          <div className="absolute -right-1.5 top-[65%] -translate-y-1/2">
            <div className="w-3 h-3 rounded-full bg-red-500 border-2 border-red-500 hover:scale-125 cursor-crosshair"
              onMouseDown={(e) => onConnectionStart?.(e, node.id, 'false')} 
              title="False"
            />
          </div>
        </>
      ) : (
        <Handle 
          position="right" 
          type="output" 
          onMouseDown={(e) => {
            e.stopPropagation();
            onConnectionStart?.(e, node.id, 'output');
          }} 
        />
      )}
    </motion.div>
  );
});

export default FlowNode;
export { NODE_CONFIG };