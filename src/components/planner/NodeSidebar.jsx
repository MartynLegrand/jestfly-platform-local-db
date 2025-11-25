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
  AlertTriangle, CheckCircle, XCircle, HelpCircle, Info, Bookmark
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import NotesManager from './NotesManager';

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
};

// Flatten all nodes for search
const ALL_NODES = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) => 
  cat.nodes.map(node => ({ ...node, category: catKey, categoryLabel: cat.label, categoryColor: cat.color }))
);

export default function NodeSidebar({ collapsed = false, onDragStart, onAddNote }) {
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
    <div className="w-72 bg-surface border-r border-borderSubtle flex flex-col h-full">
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
          <div className="p-2 border-b border-borderSubtle">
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
          <NotesManager 
            onAddNoteToCanvas={onAddNote}
          />
        </TabsContent>
      </Tabs>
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
        "bg-surfaceAlt/30 hover:bg-surfaceAlt transition-all",
        "group"
      )}
    >
      <GripVertical className="w-3 h-3 text-textSecondary opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
      <div className={cn("p-1.5 rounded-md flex-shrink-0", `bg-${color}-500/20`)}>
        <Icon className={cn("w-3.5 h-3.5", `text-${color}-400`)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-textPrimary truncate">{node.label}</p>
        <p className="text-[11px] text-textSecondary truncate">{node.description}</p>
      </div>
    </div>
  );
}

export { NODE_CATEGORIES, ALL_NODES };