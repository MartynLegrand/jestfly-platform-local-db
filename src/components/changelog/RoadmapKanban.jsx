import React from 'react';
import { cn } from "@/lib/utils";
import { 
  CheckCircle, Clock, Calendar, Target, ChevronRight,
  Sparkles, ExternalLink, HelpCircle
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { 
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import { STATUS_CONFIG, TAG_COLORS } from "./types";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const COLUMN_CONFIG = [
  {
    status: "done",
    title: "Past / Done",
    icon: CheckCircle,
    description: "Features e milestones já entregues.",
  },
  {
    status: "in_progress",
    title: "Now / In Progress",
    icon: Clock,
    description: "O que estamos construindo neste momento.",
  },
  {
    status: "planned",
    title: "Next / Planned",
    icon: Calendar,
    description: "Ideias e backlog que ainda vamos fazer.",
  },
];

function RoadmapCard({ item }) {
  const status = STATUS_CONFIG[item.status] || STATUS_CONFIG.backlog;
  const tags = [item.category, item.module].filter(Boolean);

  return (
    <div className={cn(
      "rounded-lg border bg-background/70 p-3 space-y-2 transition-all hover:border-primary/30 hover:shadow-sm",
      status.border
    )}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-textPrimary line-clamp-2">{item.title}</p>
        {item.version && (
          <JBadge variant="outline" size="sm" className="text-[0.6rem] shrink-0">
            v{item.version}
          </JBadge>
        )}
      </div>

      {item.description && (
        <p className="text-xs text-textSecondary line-clamp-2">{item.description}</p>
      )}

      {/* Progress for in_progress items */}
      {item.status === 'in_progress' && item.progress > 0 && (
        <div className="pt-1">
          <div className="flex justify-between text-[0.6rem] mb-1">
            <span className="text-textSecondary">Progress</span>
            <span className="text-primary font-medium">{item.progress}%</span>
          </div>
          <Progress value={item.progress} className="h-1" />
        </div>
      )}

      <div className="flex flex-wrap gap-1 pt-1">
        {tags.slice(0, 3).map((tag) => (
          <JBadge 
            key={tag} 
            variant="secondary" 
            size="sm"
            className={cn("text-[0.6rem]", TAG_COLORS[tag] || "")}
          >
            {tag}
          </JBadge>
        ))}
        {item.milestone && (
          <JBadge variant="default" size="sm" className="text-[0.6rem]">
            {item.milestone}
          </JBadge>
        )}
      </div>
    </div>
  );
}

export default function RoadmapKanban({ items = [], assistantOn = false }) {
  const itemsByStatus = {
    done: items.filter(i => i.status === 'done').slice(0, 10),
    in_progress: items.filter(i => i.status === 'in_progress'),
    planned: items.filter(i => i.status === 'planned').slice(0, 10),
  };

  return (
    <div className="space-y-4">
      {/* Intro Text */}
      <div className="p-4 rounded-xl bg-surface border border-borderSubtle">
        <p className="text-sm text-textSecondary">
          Pense no roadmap como um quadro com três colunas: o que <span className="text-emerald-400 font-medium">já terminou</span> (Done),
          o que <span className="text-blue-400 font-medium">está em construção</span> (In Progress) e 
          o que <span className="text-amber-400 font-medium">ainda é plano</span> (Planned / Backlog).
        </p>
      </div>

      {/* Kanban Columns */}
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMN_CONFIG.map((col) => {
          const config = STATUS_CONFIG[col.status];
          const colItems = itemsByStatus[col.status] || [];
          const Icon = col.icon;

          return (
            <Card key={col.status} className={cn("border-borderSubtle", config.bg)}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className={cn("h-5 w-5", config.color)} />
                    <div>
                      <CardTitle className="text-sm">{col.title}</CardTitle>
                      <CardDescription className="text-[0.7rem]">
                        {col.description}
                      </CardDescription>
                    </div>
                  </div>
                  {assistantOn && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button className="p-1 rounded-full bg-surface text-textSecondary hover:text-textPrimary">
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="max-w-xs text-xs">
                          Cada card representa uma feature, milestone ou ideia do roadmap.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
                <JBadge variant="secondary" size="sm" className="w-fit mt-2">
                  {colItems.length} items
                </JBadge>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[60vh] overflow-y-auto">
                {colItems.length === 0 ? (
                  <p className="text-xs text-textSecondary italic py-4 text-center">
                    Nenhum item nesta coluna.
                  </p>
                ) : (
                  colItems.map((item) => (
                    <RoadmapCard key={item.id} item={item} />
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}