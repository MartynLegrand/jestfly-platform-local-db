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
  AlertTriangle, CheckCircle, XCircle, HelpCircle, Info
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Node categories
const NODE_CATEGORIES = {
  triggers: {
    label: "Triggers",
    icon: PlayCircle,
    color: "emerald",
    nodes: [
      { type: "start", label: "Start", icon: PlayCircle, description: "Flow start point" },
      { type: "schedule", label: "Schedule", icon: Clock, description: "Time-based trigger" },
      { type: "webhook_trigger", label: "Webhook", icon: Webhook, description: "External webhook" },
    ]
  },
  inputs: {
    label: "Inputs",
    icon: MessageSquare,
    color: "blue",
    nodes: [
      { type: "note", label: "Note", icon: FileText, description: "Rich text note" },
      { type: "text_input", label: "Text Input", icon: Type, description: "User text field" },
      { type: "file_input", label: "File Upload", icon: FileUp, description: "File upload" },
    ]
  },
  ai: {
    label: "AI / LLM",
    icon: Brain,
    color: "violet",
    nodes: [
      { type: "llm", label: "LLM Prompt", icon: Bot, description: "Generate with AI" },
      { type: "image_gen", label: "Image Gen", icon: Wand2, description: "Generate images" },
      { type: "analyzer", label: "Analyzer", icon: Brain, description: "Analyze content" },
    ]
  },
  logic: {
    label: "Logic",
    icon: GitBranch,
    color: "cyan",
    nodes: [
      { type: "condition", label: "Condition", icon: Filter, description: "If/else" },
      { type: "loop", label: "Loop", icon: Repeat, description: "Iterate" },
      { type: "delay", label: "Delay", icon: Timer, description: "Wait" },
    ]
  },
  jestfly: {
    label: "Jestfly",
    icon: Database,
    color: "pink",
    nodes: [
      { type: "store_item", label: "Store", icon: Store, description: "Create product" },
      { type: "airdrop", label: "Airdrop", icon: Gift, description: "Distribute" },
      { type: "nft", label: "NFT", icon: Sparkles, description: "Mint NFT" },
    ]
  },
  integrations: {
    label: "Integrations",
    icon: Link2,
    color: "slate",
    nodes: [
      { type: "email", label: "Email", icon: Mail, description: "Send email" },
      { type: "webhook", label: "Webhook", icon: Webhook, description: "HTTP call" },
    ]
  },
};

const ITEM_COLORS = {
  emerald: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', text: 'text-emerald-400' },
  blue: { bg: 'bg-blue-500/20', border: 'border-blue-500/30', text: 'text-blue-400' },
  violet: { bg: 'bg-violet-500/20', border: 'border-violet-500/30', text: 'text-violet-400' },
  cyan: { bg: 'bg-cyan-500/20', border: 'border-cyan-500/30', text: 'text-cyan-400' },
  pink: { bg: 'bg-pink-500/20', border: 'border-pink-500/30', text: 'text-pink-400' },
  slate: { bg: 'bg-slate-500/20', border: 'border-slate-500/30', text: 'text-slate-400' },
};

export default function NodeList({ onAddNode }) {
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

  const handleDragStart = (e, node, category) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: node.type,
      label: node.label,
      category,
      isNode: true
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  // Flatten for search
  const allNodes = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) => 
    cat.nodes.map(node => ({ ...node, category: catKey, categoryColor: cat.color }))
  );
  
  const filteredNodes = search 
    ? allNodes.filter(n => 
        n.label.toLowerCase().includes(search.toLowerCase()) ||
        n.description.toLowerCase().includes(search.toLowerCase())
      )
    : null;

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-2 border-b border-gray-800">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <Input
            placeholder="Search nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
          />
        </div>
      </div>

      {/* Node list */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredNodes ? (
          <div className="space-y-1">
            {filteredNodes.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">No nodes found</p>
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
          <div className="space-y-1">
            {Object.entries(NODE_CATEGORIES).map(([catKey, category]) => (
              <div key={catKey}>
                <button
                  onClick={() => toggleCategory(catKey)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-800/50 transition-colors"
                >
                  <category.icon className={cn("w-3.5 h-3.5", ITEM_COLORS[category.color]?.text)} />
                  <span className="flex-1 text-left text-xs font-semibold text-white">
                    {category.label}
                  </span>
                  <span className="text-[10px] text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded-full">
                    {category.nodes.length}
                  </span>
                  {expandedCategories[catKey] ? (
                    <ChevronDown className="w-3 h-3 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-gray-500" />
                  )}
                </button>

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

      <div className="p-2 border-t border-gray-800">
        <p className="text-[10px] text-gray-500 text-center">
          Drag nodes to canvas
        </p>
      </div>
    </div>
  );
}

function NodeItem({ node, category, color, onDragStart }) {
  const Icon = node.icon;
  const colors = ITEM_COLORS[color] || ITEM_COLORS.slate;
  
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, node, category)}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg cursor-grab active:cursor-grabbing",
        "bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600",
        "group transition-all"
      )}
    >
      <GripVertical className="w-3 h-3 text-gray-600 opacity-0 group-hover:opacity-100" />
      <div className={cn("p-1.5 rounded-md border", colors.bg, colors.border)}>
        <Icon className={cn("w-3.5 h-3.5", colors.text)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white truncate">{node.label}</p>
        <p className="text-[10px] text-gray-500 truncate">{node.description}</p>
      </div>
    </div>
  );
}

export { NODE_CATEGORIES };