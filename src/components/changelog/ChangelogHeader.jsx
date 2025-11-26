import React from 'react';
import { GitCommit, Sparkles, RefreshCw } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import moment from "moment";

export default function ChangelogHeader({
  lastUpdated,
  assistantOn,
  onAssistantToggle,
  onAskCopilot,
  onRefresh,
  isLoading,
}) {
  const formattedDate = lastUpdated 
    ? moment(lastUpdated).format('YYYY-MM-DD HH:mm')
    : '-';

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-textPrimary">
          Changelog & Roadmap
        </h1>
        <p className="text-sm text-textSecondary mt-1">
          Documentação viva das mudanças do sistema, com visão DEV / USER e roadmap conectado.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <JBadge variant="secondary" className="gap-1.5">
            <GitCommit className="h-3 w-3" />
            Last updated: {formattedDate}
          </JBadge>
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        {/* Assistant Toggle */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface border border-borderSubtle">
          <span className="text-xs text-textSecondary">Assistant</span>
          <Switch
            checked={assistantOn}
            onCheckedChange={onAssistantToggle}
          />
          <span className={`text-xs font-medium ${assistantOn ? 'text-primary' : 'text-textSecondary'}`}>
            {assistantOn ? "ON" : "OFF"}
          </span>
        </div>

        {/* Refresh */}
        <JButton 
          variant="outline" 
          size="icon"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </JButton>

        {/* Ask Copilot */}
        <JButton
          variant="default"
          className="gap-2"
          onClick={onAskCopilot}
        >
          <Sparkles className="h-4 w-4" />
          Ask Copilot
        </JButton>
      </div>
    </div>
  );
}