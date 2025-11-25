import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  FileText, Bot, Zap, Store, Gift, Sparkles, Calendar, Megaphone,
  Search, ChevronDown, ChevronRight, GripVertical, MessageSquare,
  Image, Music, Mail, Bell, Timer, Code, Database, Webhook,
  Brain, Wand2, Filter, Split, Merge, Hash, Type
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Node categories with all available nodes
const NODE_CATEGORIES = {
  inputs: {
    label: "Inputs",
    icon: MessageSquare,
    color: "emerald",
    nodes: [
      { type: "note", label: "Note", icon: FileText, description: "Text note or markdown content" },
      { type: "text_input", label: "Text Input", icon: Type, description: "User text input field" },
      { type: "file_input", label: "File Upload", icon: Image, description: "File or image upload" },
    ]
  },
  ai: {
    label: "AI / LLM",
    icon: Brain,
    color: "violet",
    nodes: [
      { type: "llm", label: "LLM Prompt", icon: Bot, description: "Generate text with AI" },
      { type: "image_gen", label: "Image Gen", icon: Wand2, description: "Generate images with AI" },
      { type: "analyzer", label: "Analyzer", icon: Brain, description: "Analyze content with AI" },
    ]
  },
  logic: {
    label: "Logic & Flow",
    icon: Split,
    color: "blue",
    nodes: [
      { type: "action", label: "Action", icon: Zap, description: "Trigger an action" },
      { type: "condition", label: "Condition", icon: Filter, description: "Conditional branching" },
      { type: "loop", label: "Loop", icon: Timer, description: "Iterate over items" },
      { type: "merge", label: "Merge", icon: Merge, description: "Combine multiple inputs" },
    ]
  },
  entities: {
    label: "Jestfly Entities",
    icon: Database,
    color: "pink",
    nodes: [
      { type: "store_item", label: "Store Item", icon: Store, description: "Create store product" },
      { type: "airdrop", label: "Airdrop", icon: Gift, description: "Create airdrop campaign" },
      { type: "nft", label: "NFT/Token", icon: Sparkles, description: "Mint NFT or token" },
      { type: "community_post", label: "Post", icon: Megaphone, description: "Create community post" },
      { type: "event", label: "Event", icon: Calendar, description: "Schedule an event" },
    ]
  },
  integrations: {
    label: "Integrations",
    icon: Webhook,
    color: "amber",
    nodes: [
      { type: "email", label: "Send Email", icon: Mail, description: "Send email notification" },
      { type: "notification", label: "Notification", icon: Bell, description: "Push notification" },
      { type: "webhook", label: "Webhook", icon: Webhook, description: "HTTP webhook call" },
      { type: "code", label: "Code Block", icon: Code, description: "Custom JavaScript" },
    ]
  }
};

// Flatten all nodes for search
const ALL_NODES = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) => 
  cat.nodes.map(node => ({ ...node, category: catKey, categoryLabel: cat.label }))
);

export default function NodeSidebar({ onDragStart, collapsed = false }) {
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
      category
    }));
    e.dataTransfer.effectAllowed = 'copy';
    onDragStart?.(node);
  };

  if (collapsed) {
    return (
      <div className="w-14 bg-surface border-r border-borderSubtle flex flex-col items-center py-4 gap-3">
        {Object.entries(NODE_CATEGORIES).map(([key, cat]) => {
          const Icon = cat.icon;
          return (
            <div 
              key={key}
              className={cn(
                "p-2.5 rounded-lg cursor-pointer transition-colors",
                `bg-${cat.color}-500/10 hover:bg-${cat.color}-500/20`
              )}
              title={cat.label}
            >
              <Icon className={cn("w-5 h-5", `text-${cat.color}-400`)} />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-64 bg-surface border-r border-borderSubtle flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-borderSubtle">
        <h3 className="font-semibold text-textPrimary mb-3">Node Library</h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
          <Input
            placeholder="Search nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-surfaceAlt border-borderSubtle h-9 text-sm"
          />
        </div>
      </div>

      {/* Node list */}
      <div className="flex-1 overflow-y-auto p-2">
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
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-surfaceAlt transition-colors"
                >
                  <category.icon className={cn("w-4 h-4", `text-${category.color}-400`)} />
                  <span className="flex-1 text-left text-sm font-medium text-textPrimary">
                    {category.label}
                  </span>
                  <span className="text-xs text-textSecondary mr-1">{category.nodes.length}</span>
                  {expandedCategories[catKey] ? (
                    <ChevronDown className="w-4 h-4 text-textSecondary" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-textSecondary" />
                  )}
                </button>

                {/* Category nodes */}
                <AnimatePresence>
                  {expandedCategories[catKey] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="pl-2 space-y-1 py-1">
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
      <div className="p-3 border-t border-borderSubtle">
        <p className="text-xs text-textSecondary text-center">
          Drag nodes to canvas or double-click
        </p>
      </div>
    </div>
  );
}

// Individual node item (draggable)
function NodeItem({ node, category, color = "gray", onDragStart }) {
  const Icon = node.icon;
  
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, node, category)}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg cursor-grab active:cursor-grabbing",
        "border border-transparent hover:border-borderSubtle",
        "bg-surfaceAlt/50 hover:bg-surfaceAlt transition-all",
        "group"
      )}
    >
      <GripVertical className="w-3 h-3 text-textSecondary opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className={cn("p-1.5 rounded-md", `bg-${color}-500/20`)}>
        <Icon className={cn("w-3.5 h-3.5", `text-${color}-400`)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-textPrimary truncate">{node.label}</p>
        <p className="text-xs text-textSecondary truncate">{node.description}</p>
      </div>
    </div>
  );
}

export { NODE_CATEGORIES, ALL_NODES };