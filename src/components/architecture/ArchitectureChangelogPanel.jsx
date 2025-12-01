import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  History, X, ChevronDown, ChevronRight, FileCode, GitBranch,
  Plus, Edit2, Trash2, Link2, Unlink2, RefreshCw, User, Clock,
  Filter, Search, Code2, Database, AlertTriangle
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Change type config
const CHANGE_TYPE_CONFIG = {
  create: { icon: Plus, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Criação' },
  update: { icon: Edit2, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Atualização' },
  delete: { icon: Trash2, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Remoção' },
  link: { icon: Link2, color: 'text-purple-400', bg: 'bg-purple-500/10', label: 'Conexão' },
  unlink: { icon: Unlink2, color: 'text-amber-400', bg: 'bg-amber-500/10', label: 'Desconexão' },
  status_change: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', label: 'Status' },
  sync: { icon: RefreshCw, color: 'text-cyan-400', bg: 'bg-cyan-500/10', label: 'Sincronização' }
};

// Change log entry component
function ChangeLogEntry({ entry, isExpanded, onToggle }) {
  const typeConfig = CHANGE_TYPE_CONFIG[entry.change_type] || CHANGE_TYPE_CONFIG.update;
  const Icon = typeConfig.icon;
  
  return (
    <div className="border border-gray-800 rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-start gap-3 p-3 hover:bg-gray-800/50 transition-colors text-left"
      >
        <div className={cn("p-2 rounded-lg shrink-0", typeConfig.bg)}>
          <Icon className={cn("w-4 h-4", typeConfig.color)} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <JBadge variant="outline" size="sm">{typeConfig.label}</JBadge>
            <span className="text-xs text-gray-500">
              {format(new Date(entry.created_date), "dd MMM, HH:mm", { locale: ptBR })}
            </span>
          </div>
          <p className="text-sm text-white truncate">{entry.change_summary}</p>
          <div className="flex items-center gap-2 mt-1">
            <User className="w-3 h-3 text-gray-500" />
            <span className="text-xs text-gray-500">{entry.changed_by}</span>
          </div>
        </div>
        
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-500 shrink-0" />
        )}
      </button>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-800 bg-gray-900/50 overflow-hidden"
          >
            <div className="p-3 space-y-3">
              {/* Affected files */}
              {entry.affected_files?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Arquivos afetados:</p>
                  <div className="space-y-1">
                    {entry.affected_files.map((file, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <FileCode className="w-3 h-3 text-gray-500" />
                        <code className="text-xs text-blue-300">{file}</code>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Source prompt */}
              {entry.source_prompt && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Prompt original:</p>
                  <p className="text-xs text-gray-300 bg-gray-800 rounded p-2 italic">
                    "{entry.source_prompt}"
                  </p>
                </div>
              )}
              
              {/* Change details */}
              {entry.change_details && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Detalhes técnicos:</p>
                  <pre className="text-xs text-gray-400 bg-gray-800 rounded p-2 overflow-auto max-h-40 font-mono">
                    {JSON.stringify(entry.change_details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ArchitectureChangelogPanel({ nodeId, isOpen, onClose }) {
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch changelog
  const { data: changelog = [], isLoading, refetch } = useQuery({
    queryKey: ['arch-changelog', nodeId],
    queryFn: async () => {
      if (nodeId) {
        return base44.entities.ArchitectureChangeLog.filter({ node_id: nodeId }, '-created_date', 50);
      }
      return base44.entities.ArchitectureChangeLog.list('-created_date', 100);
    },
    enabled: isOpen
  });

  // Filter entries
  const filteredEntries = changelog.filter(entry => {
    if (filter !== 'all' && entry.change_type !== filter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        entry.change_summary?.toLowerCase().includes(q) ||
        entry.changed_by?.toLowerCase().includes(q) ||
        entry.affected_files?.some(f => f.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Group by date
  const groupedByDate = filteredEntries.reduce((acc, entry) => {
    const date = format(new Date(entry.created_date), 'yyyy-MM-dd');
    if (!acc[date]) acc[date] = [];
    acc[date].push(entry);
    return acc;
  }, {});

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="fixed right-0 top-0 bottom-0 w-[400px] bg-gray-900 border-l border-gray-800 flex flex-col z-40 shadow-2xl"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-800/30">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-white">Changelog</h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-800 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        
        {/* Filters */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="pl-8 h-8 bg-gray-800 border-gray-700 text-sm"
            />
          </div>
          
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-32 h-8 bg-gray-800 border-gray-700 text-xs">
              <SelectValue placeholder="Filtrar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="create">Criações</SelectItem>
              <SelectItem value="update">Atualizações</SelectItem>
              <SelectItem value="delete">Remoções</SelectItem>
              <SelectItem value="link">Conexões</SelectItem>
              <SelectItem value="sync">Sincronização</SelectItem>
            </SelectContent>
          </Select>
          
          <JButton size="sm" variant="ghost" onClick={() => refetch()}>
            <RefreshCw className="w-3 h-3" />
          </JButton>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-8">
            <History className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Nenhuma alteração registrada</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedByDate).map(([date, entries]) => (
              <div key={date}>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-xs font-medium text-gray-400">
                    {format(new Date(date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                  </span>
                  <div className="flex-1 h-px bg-gray-800" />
                </div>
                
                <div className="space-y-2">
                  {entries.map((entry) => (
                    <ChangeLogEntry
                      key={entry.id}
                      entry={entry}
                      isExpanded={expandedId === entry.id}
                      onToggle={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-800 bg-gray-800/30">
        <p className="text-xs text-gray-500 text-center">
          {filteredEntries.length} alterações registradas
        </p>
      </div>
    </motion.div>
  );
}