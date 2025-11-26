import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronDown, ChevronUp, Calendar, Code2, User, HelpCircle,
  CheckCircle, Clock, Target, ExternalLink
} from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { 
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import JBadge from "@/components/ui/JBadge";
import DevCodeGrid from "./DevCodeGrid";
import UserStepsVisualizer from "./UserStepsVisualizer";
import { VIEW_MODES, TAG_COLORS, STATUS_CONFIG } from "./types";
import moment from "moment";

function SectionHeader({ label, description, icon: Icon, assistantOn, tooltip }) {
  return (
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div>
          <span className="text-sm font-semibold text-textPrimary">{label}</span>
          <p className="text-xs text-textSecondary">{description}</p>
        </div>
      </div>
      {assistantOn && tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="p-1.5 rounded-full border border-dashed border-textSecondary/30 hover:border-primary/50 transition-colors">
              <HelpCircle className="h-3.5 w-3.5 text-textSecondary" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p className="max-w-xs text-xs">{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

export default function ChangelogEntryCardV2({ 
  entry, 
  viewMode = VIEW_MODES.BOTH, 
  assistantOn = false 
}) {
  const [expanded, setExpanded] = useState(false);

  const showDev = viewMode === VIEW_MODES.DEV || viewMode === VIEW_MODES.BOTH;
  const showUser = viewMode === VIEW_MODES.USER || viewMode === VIEW_MODES.BOTH;
  
  const status = STATUS_CONFIG[entry.roadmap_status || entry.status] || STATUS_CONFIG.done;
  const StatusIcon = status.label === "Done" ? CheckCircle 
    : status.label === "In Progress" ? Clock 
    : Target;

  // Parse dev_content if it exists
  const devBlocks = entry.dev_content ? [
    entry.dev_content.frontend_code && {
      scope: "FRONTEND",
      title: "Frontend Changes",
      description: entry.dev_content.frontend_explanation || "",
      code: entry.dev_content.frontend_code,
      filePath: entry.dev_content.components_affected?.[0] || "",
      entityNames: entry.dev_content.components_affected || [],
    },
    entry.dev_content.backend_code && {
      scope: "BACKEND",
      title: "Backend Changes",
      description: entry.dev_content.backend_explanation || "",
      code: entry.dev_content.backend_code,
      filePath: "",
      apiRoutes: entry.dev_content.routes_affected || [],
    },
    entry.dev_content.db_code && {
      scope: "DB",
      title: "Database Changes",
      description: entry.dev_content.db_explanation || "",
      code: entry.dev_content.db_code,
      tables: entry.dev_content.entities_affected || [],
    },
  ].filter(Boolean) : [];

  // Parse user_content if it exists
  const userSteps = entry.user_content?.steps || [];

  const tags = [entry.category].filter(Boolean);

  return (
    <Card className={cn(
      "border-borderSubtle bg-surface/60 backdrop-blur transition-all hover:border-primary/20",
      expanded && "ring-1 ring-primary/10"
    )}>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="flex-1 min-w-0">
            {/* Title Row */}
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-semibold text-textPrimary">{entry.title}</h3>
              {entry.version && (
                <JBadge variant="default" size="sm">v{entry.version}</JBadge>
              )}
              <div className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full", status.bg)}>
                <StatusIcon className={cn("h-3 w-3", status.color)} />
                <span className={cn("text-xs font-medium", status.color)}>{status.label}</span>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-textSecondary mt-1.5">{entry.description}</p>

            {/* Meta Row */}
            <div className="flex items-center gap-3 mt-3 flex-wrap">
              {entry.release_date && (
                <div className="flex items-center gap-1 text-xs text-textSecondary">
                  <Calendar className="h-3 w-3" />
                  {moment(entry.release_date).format('MMM D, YYYY')}
                </div>
              )}
              {tags.map((tag) => (
                <JBadge 
                  key={tag} 
                  variant="secondary" 
                  size="sm"
                  className={TAG_COLORS[tag] || ""}
                >
                  {tag}
                </JBadge>
              ))}
            </div>
          </div>

          {/* Expand Button */}
          <button
            onClick={() => setExpanded(!expanded)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg border transition-all",
              expanded 
                ? "bg-primary/10 border-primary/30 text-primary" 
                : "bg-surface border-borderSubtle text-textSecondary hover:border-primary/30 hover:text-textPrimary"
            )}
          >
            <span className="text-xs font-medium">
              {expanded ? "Collapse" : "Expand"}
            </span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </CardHeader>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="pt-0 space-y-6">
              {/* DEV Section */}
              {showDev && devBlocks.length > 0 && (
                <div className="pt-4 border-t border-borderSubtle">
                  <SectionHeader
                    label="DEV"
                    description="Visão técnica: frontend, backend e database."
                    icon={Code2}
                    assistantOn={assistantOn}
                    tooltip="Aqui você vê detalhes técnicos da implementação: código, APIs e migrações de banco."
                  />
                  <DevCodeGrid blocks={devBlocks} assistantOn={assistantOn} />
                </div>
              )}

              {/* USER Section */}
              {showUser && userSteps.length > 0 && (
                <div className="pt-4 border-t border-borderSubtle">
                  <SectionHeader
                    label="USER"
                    description="Tutorial de uso: passo a passo visual."
                    icon={User}
                    assistantOn={assistantOn}
                    tooltip="Aqui você encontra passos simples mostrando como usar a interface."
                  />
                  <UserStepsVisualizer steps={userSteps} assistantOn={assistantOn} />
                </div>
              )}

              {/* Tips */}
              {entry.user_content?.tips?.length > 0 && showUser && (
                <div className="pt-4 border-t border-borderSubtle">
                  <h4 className="text-sm font-medium text-textPrimary mb-2">💡 Dicas</h4>
                  <ul className="space-y-1">
                    {entry.user_content.tips.map((tip, i) => (
                      <li key={i} className="text-xs text-textSecondary flex items-start gap-2">
                        <span className="text-primary">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}