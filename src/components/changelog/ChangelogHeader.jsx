import React from 'react';
import { Clock, HelpCircle, MessageSquare, ToggleLeft, ToggleRight } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import moment from 'moment';

const ChangelogHeader = ({ lastUpdate, assistantOn, onToggleAssistant, onOpenCopilot }) => {
  return (
    <div className="bg-surface border-b border-borderSubtle">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Title & Description */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-textPrimary">
                📋 Changelog & Roadmap
              </h1>
              <JBadge variant="success" size="sm">LIVE</JBadge>
            </div>
            <p className="text-textSecondary text-sm sm:text-base">
              Documentação viva do sistema • Estado atual, mudanças e planos futuros
            </p>
            {lastUpdate && (
              <div className="flex items-center gap-2 mt-2 text-xs text-textSecondary">
                <Clock className="h-3 w-3" />
                Última atualização: {moment(lastUpdate).format('DD/MM/YYYY HH:mm')}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Assistant Toggle */}
            <button
              onClick={onToggleAssistant}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg border transition-all
                ${assistantOn 
                  ? 'bg-primary/10 border-primary text-primary' 
                  : 'bg-surface border-borderSubtle text-textSecondary hover:text-textPrimary'
                }
              `}
            >
              {assistantOn ? (
                <ToggleRight className="h-5 w-5" />
              ) : (
                <ToggleLeft className="h-5 w-5" />
              )}
              <span className="text-sm font-medium">
                Assistente: {assistantOn ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Ask Copilot Button */}
            <JButton onClick={onOpenCopilot} glow>
              <MessageSquare className="h-4 w-4 mr-2" />
              Ask Copilot
            </JButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChangelogHeader;