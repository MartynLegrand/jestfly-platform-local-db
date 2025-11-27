import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { PageShell, SectionBlock } from "@/components/ui/PageShell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, FileText, Target, Sparkles } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import RoadmapView from "@/components/changelog/RoadmapView";
import LoadingState from "@/components/ui/LoadingState";

export default function AdminChangelog() {
  const [activeTab, setActiveTab] = useState("roadmap");

  // Fetch roadmap items
  const { data: roadmapItems = [], isLoading: loadingRoadmap } = useQuery({
    queryKey: ['admin-roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.filter({ is_visible: true }, '-order', 100),
  });

  // Fetch changelog entries
  const { data: changelogEntries = [], isLoading: loadingChangelog } = useQuery({
    queryKey: ['admin-changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.filter({ is_published: true }, '-release_date', 50),
  });

  if (loadingRoadmap || loadingChangelog) {
    return <LoadingState message="Carregando dados..." />;
  }

  return (
    <PageShell
      title="Changelog & Roadmap"
      subtitle="Acompanhe o progresso do desenvolvimento da plataforma"
      actions={
        <JButton variant="default" className="gap-2">
          <Plus className="h-4 w-4" />
          Novo Item
        </JButton>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-surface border border-borderSubtle">
          <TabsTrigger value="roadmap" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Target className="h-4 w-4" />
            Roadmap
          </TabsTrigger>
          <TabsTrigger value="changelog" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
            <FileText className="h-4 w-4" />
            Changelog
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roadmap">
          <RoadmapView items={roadmapItems} />
        </TabsContent>

        <TabsContent value="changelog">
          <SectionBlock title="Últimas Atualizações">
            {changelogEntries.length === 0 ? (
              <JCard className="p-8 text-center">
                <Sparkles className="h-12 w-12 text-textSecondary mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-textPrimary mb-2">Nenhuma entrada no changelog</h3>
                <p className="text-textSecondary">As atualizações da plataforma aparecerão aqui.</p>
              </JCard>
            ) : (
              <div className="space-y-4">
                {changelogEntries.map(entry => (
                  <JCard key={entry.id} className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-textPrimary">{entry.title}</h4>
                        {entry.version && (
                          <span className="text-xs text-primary font-medium">v{entry.version}</span>
                        )}
                      </div>
                      <span className="text-xs text-textSecondary">{entry.release_date}</span>
                    </div>
                    <p className="text-sm text-textSecondary">{entry.description}</p>
                  </JCard>
                ))}
              </div>
            )}
          </SectionBlock>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}