import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronDown, ChevronUp, Sparkles, Wrench, Bug, 
  AlertTriangle, Shield, Layout, Database, Palette, Zap, Server,
  Calendar, Tag, Code, User
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import ChangelogDevSection from "./ChangelogDevSection";
import ChangelogUserSection from "./ChangelogUserSection";
import { CopilotTooltip } from "./CopilotAssistant";
import moment from "moment";

const typeConfig = {
  feature: { label: "Feature", icon: Sparkles, color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  improvement: { label: "Melhoria", icon: Wrench, color: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
  fix: { label: "Correção", icon: Bug, color: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
  breaking: { label: "Breaking", icon: AlertTriangle, color: "bg-red-500/10 text-red-400 border-red-500/30" },
  security: { label: "Segurança", icon: Shield, color: "bg-purple-500/10 text-purple-400 border-purple-500/30" },
};

const categoryConfig = {
  frontend: { label: "Frontend", icon: Layout, color: "text-blue-400" },
  backend: { label: "Backend", icon: Server, color: "text-emerald-400" },
  database: { label: "Database", icon: Database, color: "text-amber-400" },
  ux: { label: "UX/UI", icon: Palette, color: "text-pink-400" },
  infrastructure: { label: "Infra", icon: Zap, color: "text-purple-400" },
};

export default function ChangelogEntryCard({ entry, defaultExpanded = false, showCopilotHelp = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const type = typeConfig[entry.type] || typeConfig.feature;
  const category = categoryConfig[entry.category] || categoryConfig.frontend;
  const TypeIcon = type.icon;
  const CategoryIcon = category.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      layout
    >
      <JCard className={cn("overflow-hidden", expanded && "ring-1 ring-primary/20")}>
        {/* Header */}
        <CopilotTooltip 
          enabled={showCopilotHelp}
          content="Este é um item do Changelog. Clique para expandir e ver detalhes técnicos (DEV) ou tutorial de uso (USER)."
        >
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full p-4 flex items-start gap-4 text-left hover:bg-surface/50 transition-colors"
          >
            {/* Type Icon */}
            <div className={cn("p-2 rounded-lg border", type.color)}>
              <TypeIcon className="h-5 w-5" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {entry.version && (
                  <JBadge variant="outline" size="sm">v{entry.version}</JBadge>
                )}
                <JBadge className={type.color} size="sm">
                  {type.label}
                </JBadge>
                <div className="flex items-center gap-1 text-xs text-textSecondary">
                  <CategoryIcon className={cn("h-3 w-3", category.color)} />
                  {category.label}
                </div>
              </div>
              <h3 className="font-semibold text-textPrimary">{entry.title}</h3>
              <p className="text-sm text-textSecondary line-clamp-2 mt-1">
                {entry.description}
              </p>
              {entry.release_date && (
                <div className="flex items-center gap-1 mt-2 text-xs text-textSecondary">
                  <Calendar className="h-3 w-3" />
                  {moment(entry.release_date).format('DD/MM/YYYY')}
                </div>
              )}
            </div>

            {/* Expand Icon */}
            <div className="flex-shrink-0">
              {expanded ? (
                <ChevronUp className="h-5 w-5 text-textSecondary" />
              ) : (
                <ChevronDown className="h-5 w-5 text-textSecondary" />
              )}
            </div>
          </button>
        </CopilotTooltip>

        {/* Expanded Content */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-borderSubtle"
            >
              <div className="p-4">
                <Tabs defaultValue="dev">
                  <TabsList className="bg-backgroundAlt border border-borderSubtle mb-4">
                    <CopilotTooltip 
                      enabled={showCopilotHelp}
                      content="Visão técnica: código, APIs, banco de dados e componentes afetados."
                    >
                      <TabsTrigger value="dev" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                        <Code className="h-4 w-4 mr-2" />
                        DEV
                      </TabsTrigger>
                    </CopilotTooltip>
                    <CopilotTooltip 
                      enabled={showCopilotHelp}
                      content="Tutorial passo a passo para usuários aprenderem a usar esta funcionalidade."
                    >
                      <TabsTrigger value="user" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                        <User className="h-4 w-4 mr-2" />
                        USER
                      </TabsTrigger>
                    </CopilotTooltip>
                  </TabsList>

                  <TabsContent value="dev">
                    <ChangelogDevSection entry={entry} showCopilotHelp={showCopilotHelp} />
                  </TabsContent>

                  <TabsContent value="user">
                    <ChangelogUserSection entry={entry} showCopilotHelp={showCopilotHelp} />
                  </TabsContent>
                </Tabs>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </JCard>
    </motion.div>
  );
}