import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { Code, Database, Layout, ChevronDown, ChevronUp, Copy, Check, ExternalLink } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { toast } from "sonner";

const CodeBlock = ({ code, language, title }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Código copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  if (!code) return null;

  return (
    <div className="rounded-lg overflow-hidden border border-borderSubtle">
      <div className="flex items-center justify-between px-4 py-2 bg-surface border-b border-borderSubtle">
        <span className="text-xs font-medium text-textSecondary">{title || language}</span>
        <button onClick={handleCopy} className="p-1 hover:bg-backgroundAlt rounded transition-colors">
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-textSecondary" />}
        </button>
      </div>
      <pre className="p-4 bg-backgroundAlt overflow-x-auto text-sm">
        <code className="text-textPrimary font-mono">{code}</code>
      </pre>
    </div>
  );
};

const LayerSection = ({ icon: Icon, title, code, explanation, color }) => {
  const [expanded, setExpanded] = useState(true);

  if (!code && !explanation) return null;

  return (
    <div className="border border-borderSubtle rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center justify-between p-4 transition-colors",
          expanded ? "bg-surface" : "bg-backgroundAlt hover:bg-surface"
        )}
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", color)}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="font-medium text-textPrimary">{title}</span>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-textSecondary" /> : <ChevronDown className="h-4 w-4 text-textSecondary" />}
      </button>
      
      {expanded && (
        <div className="p-4 space-y-4 border-t border-borderSubtle">
          {code && <CodeBlock code={code} title={title} />}
          {explanation && (
            <p className="text-sm text-textSecondary leading-relaxed">{explanation}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default function ChangelogDevSection({ entry, showCopilotHelp }) {
  const dev = entry.dev_content || {};

  return (
    <div className="space-y-6">
      {/* Header com metadata técnica */}
      <div className="flex flex-wrap gap-2">
        {dev.components_affected?.map((comp, i) => (
          <JBadge key={i} variant="outline" size="sm">
            <Layout className="h-3 w-3 mr-1" />
            {comp}
          </JBadge>
        ))}
        {dev.routes_affected?.map((route, i) => (
          <JBadge key={i} variant="info" size="sm">
            <ExternalLink className="h-3 w-3 mr-1" />
            {route}
          </JBadge>
        ))}
        {dev.entities_affected?.map((entity, i) => (
          <JBadge key={i} variant="warning" size="sm">
            <Database className="h-3 w-3 mr-1" />
            {entity}
          </JBadge>
        ))}
      </div>

      {/* Camadas */}
      <div className="space-y-4">
        <LayerSection
          icon={Layout}
          title="Frontend"
          code={dev.frontend_code}
          explanation={dev.frontend_explanation}
          color="bg-blue-500/10 text-blue-400"
        />
        <LayerSection
          icon={Code}
          title="Backend"
          code={dev.backend_code}
          explanation={dev.backend_explanation}
          color="bg-emerald-500/10 text-emerald-400"
        />
        <LayerSection
          icon={Database}
          title="Database"
          code={dev.db_code}
          explanation={dev.db_explanation}
          color="bg-amber-500/10 text-amber-400"
        />
      </div>

      {/* UI Preview */}
      {dev.ui_preview_url && (
        <JCard className="p-4">
          <h4 className="text-sm font-medium text-textSecondary mb-3">Preview da UI</h4>
          <img 
            src={dev.ui_preview_url} 
            alt="UI Preview" 
            className="w-full rounded-lg border border-borderSubtle"
          />
        </JCard>
      )}
    </div>
  );
}