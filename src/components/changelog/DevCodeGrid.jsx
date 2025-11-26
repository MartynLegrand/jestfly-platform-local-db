import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Layout, Server, Database, Code2, ChevronDown, ChevronRight,
  Copy, Check, FileCode, Link as LinkIcon, Table, Shield
} from "lucide-react";
import { 
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import JBadge from "@/components/ui/JBadge";
import { toast } from "sonner";

const SCOPE_CONFIG = {
  FRONTEND: {
    icon: Layout,
    label: "Frontend",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
  },
  BACKEND: {
    icon: Server,
    label: "Backend",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
  },
  DB: {
    icon: Database,
    label: "Database",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
};

function CodeBlock({ code, filePath }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Código copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      {filePath && (
        <div className="flex items-center gap-1.5 px-2 py-1 bg-backgroundAlt rounded-t-md border-x border-t border-borderSubtle">
          <FileCode className="h-3 w-3 text-textSecondary" />
          <span className="text-[0.65rem] text-textSecondary font-mono truncate">
            {filePath}
          </span>
        </div>
      )}
      <pre className={cn(
        "max-h-48 overflow-auto bg-background p-3 text-[0.7rem] leading-relaxed font-mono border border-borderSubtle",
        filePath ? "rounded-b-md" : "rounded-md"
      )}>
        <code className="text-textPrimary">{code}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 p-1.5 rounded bg-surface/80 border border-borderSubtle opacity-0 group-hover:opacity-100 transition-opacity"
      >
        {copied ? (
          <Check className="h-3 w-3 text-emerald-400" />
        ) : (
          <Copy className="h-3 w-3 text-textSecondary" />
        )}
      </button>
    </div>
  );
}

function DevBlockCard({ block, assistantOn }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="space-y-2 rounded-lg bg-background/50 border border-borderSubtle p-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <p className="text-xs font-medium text-textPrimary">{block.title}</p>
        </div>
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5 text-textSecondary" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-textSecondary" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-2 overflow-hidden"
          >
            {block.code && (
              <CodeBlock code={block.code} filePath={block.filePath} />
            )}

            <p className="text-[0.7rem] text-textSecondary leading-relaxed">
              {block.description}
            </p>

            {/* Entity Names */}
            {block.entityNames?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <span className="text-[0.6rem] text-textSecondary">Entities:</span>
                {block.entityNames.map((name, i) => (
                  <JBadge key={i} variant="outline" size="sm" className="text-[0.6rem]">
                    {name}
                  </JBadge>
                ))}
              </div>
            )}

            {/* API Routes (Backend) */}
            {block.apiRoutes?.length > 0 && (
              <div className="flex items-start gap-2 text-[0.65rem]">
                <LinkIcon className="h-3 w-3 text-textSecondary mt-0.5" />
                <div className="flex flex-wrap gap-1">
                  {block.apiRoutes.map((route, i) => (
                    <code key={i} className="px-1.5 py-0.5 bg-purple-500/10 text-purple-400 rounded font-mono">
                      {route}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {/* Tables (DB) */}
            {block.tables?.length > 0 && (
              <div className="flex items-start gap-2 text-[0.65rem]">
                <Table className="h-3 w-3 text-textSecondary mt-0.5" />
                <div className="flex flex-wrap gap-1">
                  {block.tables.map((table, i) => (
                    <code key={i} className="px-1.5 py-0.5 bg-amber-500/10 text-amber-400 rounded font-mono">
                      {table}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {/* Migration ID */}
            {block.migrationId && (
              <div className="flex items-center gap-2 text-[0.65rem]">
                <Shield className="h-3 w-3 text-textSecondary" />
                <span className="text-textSecondary">Migration:</span>
                <code className="px-1.5 py-0.5 bg-surface text-textPrimary rounded font-mono">
                  {block.migrationId}
                </code>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DevCodeGrid({ blocks = [], assistantOn }) {
  const frontend = blocks.filter((b) => b.scope === "FRONTEND");
  const backend = blocks.filter((b) => b.scope === "BACKEND");
  const db = blocks.filter((b) => b.scope === "DB");

  const columns = [
    { scope: "FRONTEND", items: frontend },
    { scope: "BACKEND", items: backend },
    { scope: "DB", items: db },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {columns.map((col) => {
        const config = SCOPE_CONFIG[col.scope];
        const Icon = config.icon;

        return (
          <div
            key={col.scope}
            className={cn(
              "flex flex-col gap-3 rounded-xl border p-4",
              config.bg, config.border
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className={cn("h-4 w-4", config.color)} />
                <span className="text-sm font-medium text-textPrimary">{config.label}</span>
              </div>
              {assistantOn && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="p-1 rounded-full bg-surface text-textSecondary hover:text-textPrimary">
                      <Code2 className="h-3 w-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p className="max-w-xs text-xs">
                      Blocos de código e explicações para {config.label}.
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            <div className="space-y-3 flex-1">
              {col.items.length === 0 ? (
                <p className="text-xs text-textSecondary italic">
                  Nenhuma mudança nesta camada.
                </p>
              ) : (
                col.items.map((block, i) => (
                  <DevBlockCard key={i} block={block} assistantOn={assistantOn} />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}