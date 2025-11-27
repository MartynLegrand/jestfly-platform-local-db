import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Code, Database, Layout, ChevronDown, ChevronRight,
  FileCode, Server, HardDrive, Eye, HelpCircle, ExternalLink
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { cn } from "@/lib/utils";
import moment from 'moment';

const CodeBlock = ({ code, language, title }) => (
  <div className="rounded-lg overflow-hidden border border-borderSubtle">
    <div className="bg-surfaceAlt px-4 py-2 flex items-center justify-between border-b border-borderSubtle">
      <span className="text-xs text-textSecondary font-mono">{title}</span>
      <JBadge variant="secondary" size="sm">{language}</JBadge>
    </div>
    <pre className="bg-[#0d1117] p-4 overflow-x-auto">
      <code className="text-sm font-mono text-[#c9d1d9]">{code}</code>
    </pre>
  </div>
);

const LayerSection = ({ icon: Icon, title, color, children, assistantOn }) => {
  const [expanded, setExpanded] = useState(true);
  
  return (
    <div className="mb-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-3 bg-surface rounded-lg border border-borderSubtle hover:border-primary/30 transition-all"
      >
        <Icon className={cn("h-5 w-5", color)} />
        <span className="font-medium text-textPrimary flex-1 text-left">{title}</span>
        {assistantOn && (
          <HelpCircle className="h-4 w-4 text-primary cursor-help" />
        )}
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-textSecondary" />
        ) : (
          <ChevronRight className="h-4 w-4 text-textSecondary" />
        )}
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pl-4 mt-3 space-y-3 border-l-2 border-borderSubtle ml-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ChangelogDevSection = ({ entries, assistantOn }) => {
  const [expandedEntries, setExpandedEntries] = useState({});

  const toggleEntry = (id) => {
    setExpandedEntries(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Group entries by version
  const groupedByVersion = entries.reduce((acc, entry) => {
    const version = entry.version || 'Sem versão';
    if (!acc[version]) acc[version] = [];
    acc[version].push(entry);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-xl p-6 border border-primary/20">
        <div className="flex items-center gap-3 mb-2">
          <Code className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-bold text-textPrimary">Visão de Desenvolvedor</h2>
          {assistantOn && (
            <div className="relative group">
              <HelpCircle className="h-5 w-5 text-primary cursor-help" />
              <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-surface border border-borderSubtle rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                <p className="text-xs text-textSecondary">
                  Esta seção mostra detalhes técnicos de cada mudança: código fonte, APIs, 
                  banco de dados e arquitetura.
                </p>
              </div>
            </div>
          )}
        </div>
        <p className="text-textSecondary">
          Documentação técnica detalhada de cada mudança no sistema, separada por camadas: Frontend, Backend e Database.
        </p>
      </div>

      {/* Entries by Version */}
      {Object.entries(groupedByVersion).map(([version, versionEntries]) => (
        <div key={version} className="space-y-4">
          <div className="flex items-center gap-3">
            <JBadge variant="success" size="lg">v{version}</JBadge>
            <span className="text-sm text-textSecondary">
              {versionEntries.length} {versionEntries.length === 1 ? 'mudança' : 'mudanças'}
            </span>
          </div>

          {versionEntries.map((entry, idx) => (
            <SlideUp key={entry.id} delay={idx * 0.03}>
              <JCard className="overflow-hidden">
                {/* Entry Header */}
                <button
                  onClick={() => toggleEntry(entry.id)}
                  className="w-full p-4 flex items-start gap-4 text-left hover:bg-surface/50 transition-colors"
                >
                  <div className={cn(
                    "w-2 h-2 rounded-full mt-2 flex-shrink-0",
                    entry.type === 'feature' ? 'bg-emerald-400' :
                    entry.type === 'fix' ? 'bg-blue-400' :
                    entry.type === 'improvement' ? 'bg-amber-400' :
                    entry.type === 'breaking' ? 'bg-red-400' : 'bg-gray-400'
                  )} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <JBadge variant="secondary" size="sm">{entry.type}</JBadge>
                      <JBadge variant="outline" size="sm">{entry.category}</JBadge>
                      {entry.release_date && (
                        <span className="text-xs text-textSecondary">
                          {moment(entry.release_date).format('DD/MM/YYYY')}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-textPrimary">{entry.title}</h3>
                    {entry.description && (
                      <p className="text-sm text-textSecondary mt-1 line-clamp-2">
                        {entry.description}
                      </p>
                    )}
                  </div>
                  {expandedEntries[entry.id] ? (
                    <ChevronDown className="h-5 w-5 text-textSecondary flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-textSecondary flex-shrink-0" />
                  )}
                </button>

                {/* Expanded Content */}
                <AnimatePresence>
                  {expandedEntries[entry.id] && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 space-y-4 border-t border-borderSubtle pt-4">
                        {/* Frontend Layer */}
                        {entry.dev_content?.frontend_code && (
                          <LayerSection 
                            icon={Layout} 
                            title="Frontend" 
                            color="text-blue-400"
                            assistantOn={assistantOn}
                          >
                            <CodeBlock 
                              code={entry.dev_content.frontend_code}
                              language="JSX"
                              title="Componente React"
                            />
                            {entry.dev_content.frontend_explanation && (
                              <p className="text-sm text-textSecondary bg-surface p-3 rounded-lg">
                                💡 {entry.dev_content.frontend_explanation}
                              </p>
                            )}
                            {entry.dev_content.components_affected?.length > 0 && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-textSecondary">Componentes:</span>
                                {entry.dev_content.components_affected.map(c => (
                                  <JBadge key={c} variant="outline" size="sm">
                                    <FileCode className="h-3 w-3 mr-1" />
                                    {c}
                                  </JBadge>
                                ))}
                              </div>
                            )}
                          </LayerSection>
                        )}

                        {/* Backend Layer */}
                        {entry.dev_content?.backend_code && (
                          <LayerSection 
                            icon={Server} 
                            title="Backend" 
                            color="text-emerald-400"
                            assistantOn={assistantOn}
                          >
                            <CodeBlock 
                              code={entry.dev_content.backend_code}
                              language="JavaScript"
                              title="API / Service"
                            />
                            {entry.dev_content.backend_explanation && (
                              <p className="text-sm text-textSecondary bg-surface p-3 rounded-lg">
                                💡 {entry.dev_content.backend_explanation}
                              </p>
                            )}
                            {entry.dev_content.routes_affected?.length > 0 && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-textSecondary">Rotas:</span>
                                {entry.dev_content.routes_affected.map(r => (
                                  <JBadge key={r} variant="outline" size="sm">
                                    <ExternalLink className="h-3 w-3 mr-1" />
                                    {r}
                                  </JBadge>
                                ))}
                              </div>
                            )}
                          </LayerSection>
                        )}

                        {/* Database Layer */}
                        {entry.dev_content?.db_code && (
                          <LayerSection 
                            icon={HardDrive} 
                            title="Database" 
                            color="text-amber-400"
                            assistantOn={assistantOn}
                          >
                            <CodeBlock 
                              code={entry.dev_content.db_code}
                              language="JSON Schema"
                              title="Entity / Migration"
                            />
                            {entry.dev_content.db_explanation && (
                              <p className="text-sm text-textSecondary bg-surface p-3 rounded-lg">
                                💡 {entry.dev_content.db_explanation}
                              </p>
                            )}
                            {entry.dev_content.entities_affected?.length > 0 && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-textSecondary">Entidades:</span>
                                {entry.dev_content.entities_affected.map(e => (
                                  <JBadge key={e} variant="outline" size="sm">
                                    <Database className="h-3 w-3 mr-1" />
                                    {e}
                                  </JBadge>
                                ))}
                              </div>
                            )}
                          </LayerSection>
                        )}

                        {/* UI Preview */}
                        {entry.dev_content?.ui_preview_url && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium text-textPrimary mb-2 flex items-center gap-2">
                              <Eye className="h-4 w-4" />
                              Preview da UI
                            </h4>
                            <div className="rounded-lg overflow-hidden border border-borderSubtle">
                              <img 
                                src={entry.dev_content.ui_preview_url} 
                                alt="UI Preview"
                                className="w-full"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </JCard>
            </SlideUp>
          ))}
        </div>
      ))}

      {entries.length === 0 && (
        <JCard hover={false} className="p-12 text-center">
          <Code className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-textPrimary mb-2">Nenhuma entrada no changelog</h3>
          <p className="text-textSecondary">As mudanças técnicas aparecerão aqui conforme forem documentadas.</p>
        </JCard>
      )}
    </div>
  );
};

export default ChangelogDevSection;