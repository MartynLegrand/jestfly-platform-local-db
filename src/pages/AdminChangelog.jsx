import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  FileText, Map, Sparkles, Loader2, Code, Users, Calendar,
  TrendingUp, CheckCircle2, Clock, AlertCircle
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import moment from 'moment';
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

const AdminChangelog = () => {
  const [activeTab, setActiveTab] = useState('changelog');
  const [viewMode, setViewMode] = useState('dev');

  const { data: roadmapItems = [], isLoading: loadingRoadmap } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.list('-created_date', 500),
  });

  const { data: changelogEntries = [], isLoading: loadingChangelog } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date', 200),
  });

  const isLoading = loadingRoadmap || loadingChangelog;

  const lastUpdate = [...roadmapItems, ...changelogEntries]
    .map(i => i.updated_date || i.created_date)
    .filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a))[0];

  // Stats
  const stats = {
    totalChanges: changelogEntries.length,
    thisMonth: changelogEntries.filter(e => moment(e.created_date).isAfter(moment().startOf('month'))).length,
    inProgress: roadmapItems.filter(i => i.status === 'in_progress').length,
    planned: roadmapItems.filter(i => i.status === 'planned').length,
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <GlassBanner
          icon={FileText}
          title="Changelog & Roadmap"
          subtitle={`Documentação viva do sistema • Última atualização: ${lastUpdate ? moment(lastUpdate).fromNow() : 'N/A'}`}
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          action={
            <JButton variant="outline" size="sm" className="gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Ask Copilot</span>
            </JButton>
          }
        />

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Mudanças', value: stats.totalChanges, icon: CheckCircle2, color: 'text-emerald-400' },
            { label: 'Este Mês', value: stats.thisMonth, icon: Calendar, color: 'text-blue-400' },
            { label: 'Em Progresso', value: stats.inProgress, icon: Clock, color: 'text-amber-400' },
            { label: 'Planejados', value: stats.planned, icon: TrendingUp, color: 'text-purple-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-white/5", stat.color)}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl">
              <TabsTrigger 
                value="changelog" 
                className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg px-4"
              >
                <FileText className="h-4 w-4 mr-2" />
                Changelog
              </TabsTrigger>
              <TabsTrigger 
                value="roadmap"
                className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg px-4"
              >
                <Map className="h-4 w-4 mr-2" />
                Roadmap
              </TabsTrigger>
            </TabsList>

            {activeTab === 'changelog' && (
              <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('dev')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    viewMode === 'dev' 
                      ? "bg-purple-500 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Code className="w-3.5 h-3.5" />
                  DEV
                </button>
                <button
                  onClick={() => setViewMode('user')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    viewMode === 'user' 
                      ? "bg-purple-500 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Users className="w-3.5 h-3.5" />
                  USER
                </button>
              </div>
            )}
          </div>

          {/* Changelog Tab */}
          <TabsContent value="changelog" className="mt-0 space-y-4">
            {changelogEntries.length === 0 ? (
              <GlassCard padding="lg" className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhuma entrada ainda</h3>
                <p className="text-gray-500">O changelog será preenchido conforme as atualizações forem lançadas</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {changelogEntries.slice(0, 20).map((entry, i) => (
                  <GlassCard key={entry.id} padding="default" hover glow glowColor="purple">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-white">{entry.title || 'Atualização'}</h3>
                          <JBadge variant={entry.type === 'feature' ? 'success' : entry.type === 'fix' ? 'info' : 'secondary'} size="sm">
                            {entry.type || 'update'}
                          </JBadge>
                        </div>
                        <p className="text-sm text-gray-400 mt-1 line-clamp-2">{entry.description}</p>
                        <p className="text-xs text-gray-600 mt-2">{moment(entry.created_date).format('D MMM YYYY')}</p>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Roadmap Tab */}
          <TabsContent value="roadmap" className="mt-0">
            <div className="grid md:grid-cols-3 gap-4">
              {['planned', 'in_progress', 'completed'].map(status => {
                const items = roadmapItems.filter(i => i.status === status);
                const statusConfig = {
                  planned: { label: 'Planejado', color: 'text-blue-400', bg: 'bg-blue-500/20' },
                  in_progress: { label: 'Em Progresso', color: 'text-amber-400', bg: 'bg-amber-500/20' },
                  completed: { label: 'Concluído', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
                }[status];

                return (
                  <div key={status}>
                    <div className={cn("flex items-center gap-2 mb-3 px-3 py-2 rounded-lg", statusConfig.bg)}>
                      <div className={cn("w-2 h-2 rounded-full", statusConfig.color.replace('text-', 'bg-'))} />
                      <span className={cn("font-medium text-sm", statusConfig.color)}>{statusConfig.label}</span>
                      <span className="text-xs text-gray-500 ml-auto">{items.length}</span>
                    </div>
                    <div className="space-y-2">
                      {items.slice(0, 10).map(item => (
                        <GlassCard key={item.id} padding="sm" hover>
                          <h4 className="text-sm font-medium text-white">{item.title}</h4>
                          {item.description && (
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                          )}
                        </GlassCard>
                      ))}
                      {items.length === 0 && (
                        <p className="text-xs text-gray-600 text-center py-4">Nenhum item</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminChangelog;