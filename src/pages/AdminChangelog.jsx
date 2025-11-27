import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  FileText, Map, HelpCircle, MessageSquare, Clock,
  Loader2, ToggleLeft, ToggleRight
} from "lucide-react";
import PageShell from "@/components/ui/PageShell";
import JButton from "@/components/ui/JButton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import moment from 'moment';

// Import sub-components
import ChangelogHeader from "@/components/changelog/ChangelogHeader";
import ChangelogDevSection from "@/components/changelog/ChangelogDevSection";
import ChangelogUserSection from "@/components/changelog/ChangelogUserSection";
import RoadmapView from "@/components/changelog/RoadmapView";
import CopilotAssistant from "@/components/changelog/CopilotAssistant";

const AdminChangelog = () => {
  const [activeTab, setActiveTab] = useState('changelog');
  const [viewMode, setViewMode] = useState('dev'); // 'dev' or 'user'
  const [assistantOn, setAssistantOn] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);

  // Fetch data
  const { data: roadmapItems = [], isLoading: loadingRoadmap } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.list('-created_date', 500),
  });

  const { data: changelogEntries = [], isLoading: loadingChangelog } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date', 200),
  });

  const isLoading = loadingRoadmap || loadingChangelog;

  // Get last update time
  const lastUpdate = [...roadmapItems, ...changelogEntries]
    .map(i => i.updated_date || i.created_date)
    .filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a))[0];

  if (isLoading) {
    return (
      <PageShell title="Changelog & Roadmap" subtitle="Documentação viva do sistema">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <ChangelogHeader 
        lastUpdate={lastUpdate}
        assistantOn={assistantOn}
        onToggleAssistant={() => setAssistantOn(!assistantOn)}
        onOpenCopilot={() => setCopilotOpen(true)}
      />

      {/* Main Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <TabsList className="bg-surface border border-borderSubtle">
              <TabsTrigger 
                value="changelog" 
                className="data-[state=active]:bg-primary data-[state=active]:text-white"
              >
                <FileText className="h-4 w-4 mr-2" />
                Changelog
              </TabsTrigger>
              <TabsTrigger 
                value="roadmap"
                className="data-[state=active]:bg-primary data-[state=active]:text-white"
              >
                <Map className="h-4 w-4 mr-2" />
                Roadmap
              </TabsTrigger>
            </TabsList>

            {/* DEV/USER Toggle (only for Changelog tab) */}
            {activeTab === 'changelog' && (
              <div className="flex items-center gap-2 bg-surface border border-borderSubtle rounded-lg p-1">
                <button
                  onClick={() => setViewMode('dev')}
                  className={cn(
                    "px-4 py-2 rounded-md text-sm font-medium transition-all",
                    viewMode === 'dev' 
                      ? "bg-primary text-white" 
                      : "text-textSecondary hover:text-textPrimary"
                  )}
                >
                  🛠️ DEV
                </button>
                <button
                  onClick={() => setViewMode('user')}
                  className={cn(
                    "px-4 py-2 rounded-md text-sm font-medium transition-all",
                    viewMode === 'user' 
                      ? "bg-primary text-white" 
                      : "text-textSecondary hover:text-textPrimary"
                  )}
                >
                  👤 USER
                </button>
              </div>
            )}
          </div>

          {/* Changelog Tab */}
          <TabsContent value="changelog" className="mt-0">
            {viewMode === 'dev' ? (
              <ChangelogDevSection 
                entries={changelogEntries} 
                assistantOn={assistantOn}
              />
            ) : (
              <ChangelogUserSection 
                entries={changelogEntries}
                assistantOn={assistantOn}
              />
            )}
          </TabsContent>

          {/* Roadmap Tab */}
          <TabsContent value="roadmap" className="mt-0">
            <RoadmapView 
              items={roadmapItems}
              changelogEntries={changelogEntries}
              assistantOn={assistantOn}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Copilot Assistant Modal */}
      <CopilotAssistant 
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        context={{ roadmapItems, changelogEntries, activeTab }}
      />
    </div>
  );
};

export default AdminChangelog;