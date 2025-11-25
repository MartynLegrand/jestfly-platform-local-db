import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { 
  LayoutGrid, Store, Users, MessageSquare, Calendar, Gift, 
  FileText, Radio, Send, Palette, ToggleLeft, ToggleRight,
  Save, RefreshCw
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Switch } from "@/components/ui/switch";

const moduleIcons = {
  store: Store,
  community: Users,
  bookings: Calendar,
  airdrop: Gift,
  planner: LayoutGrid,
  live_stream: Radio,
  demo_submission: Send,
  press_kit: FileText
};

const moduleLabels = {
  store: "Store",
  community: "Community",
  bookings: "Bookings",
  airdrop: "Airdrop",
  planner: "Planner",
  live_stream: "Live Stream",
  demo_submission: "Demo Submission",
  press_kit: "Press Kit"
};

const moduleDescriptions = {
  store: "Enable JestTokens marketplace and merchandise store",
  community: "Social features, posts, and fan interactions",
  bookings: "Artist booking and scheduling system",
  airdrop: "Token airdrop campaigns and rewards",
  planner: "Visual flow builder and campaign planner",
  live_stream: "Live streaming capabilities",
  demo_submission: "Demo submission portal for new artists",
  press_kit: "Press kit and media assets page"
};

const defaultModules = {
  store: true,
  community: true,
  bookings: true,
  airdrop: true,
  planner: true,
  live_stream: false,
  demo_submission: true,
  press_kit: true
};

const AdminModules = () => {
  const queryClient = useQueryClient();
  const [modules, setModules] = useState(defaultModules);
  const [hasChanges, setHasChanges] = useState(false);

  const { data: configData, isLoading } = useQuery({
    queryKey: ['platformConfig'],
    queryFn: async () => {
      const configs = await base44.entities.PlatformConfig.list();
      return configs.find(c => c.config_key === 'main') || null;
    }
  });

  useEffect(() => {
    if (configData?.modules) {
      setModules({ ...defaultModules, ...configData.modules });
    }
  }, [configData]);

  const saveMutation = useMutation({
    mutationFn: async (newModules) => {
      if (configData) {
        return base44.entities.PlatformConfig.update(configData.id, { modules: newModules });
      } else {
        return base44.entities.PlatformConfig.create({ 
          config_key: 'main',
          modules: newModules 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platformConfig'] });
      setHasChanges(false);
      toast.success("Module settings saved successfully");
    },
    onError: () => {
      toast.error("Failed to save settings");
    }
  });

  const handleToggle = (moduleKey) => {
    setModules(prev => {
      const updated = { ...prev, [moduleKey]: !prev[moduleKey] };
      setHasChanges(true);
      return updated;
    });
  };

  const handleSave = () => {
    saveMutation.mutate(modules);
  };

  const handleReset = () => {
    if (configData?.modules) {
      setModules({ ...defaultModules, ...configData.modules });
    } else {
      setModules(defaultModules);
    }
    setHasChanges(false);
  };

  const enabledCount = Object.values(modules).filter(Boolean).length;
  const totalCount = Object.keys(modules).length;

  return (
    <PageShell
      title="Platform Modules"
      subtitle="Enable or disable platform features"
      actions={
        <div className="flex items-center gap-2">
          {hasChanges && (
            <>
              <JButton variant="ghost" onClick={handleReset}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Reset
              </JButton>
              <JButton onClick={handleSave} glow>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </JButton>
            </>
          )}
        </div>
      }
    >
      {/* Summary */}
      <SectionBlock>
        <JCard variant="glass">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-textPrimary">Module Status</h3>
              <p className="text-textSecondary">
                {enabledCount} of {totalCount} modules enabled
              </p>
            </div>
            <JBadge variant={enabledCount === totalCount ? "success" : "default"} size="lg">
              {Math.round((enabledCount / totalCount) * 100)}% Active
            </JBadge>
          </div>
        </JCard>
      </SectionBlock>

      {/* Module Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {Object.keys(modules).map((moduleKey, idx) => {
          const IconComponent = moduleIcons[moduleKey] || LayoutGrid;
          const isEnabled = modules[moduleKey];
          
          return (
            <SlideUp key={moduleKey} delay={idx * 0.05}>
              <JCard 
                variant={isEnabled ? "elevated" : "outline"}
                className={!isEnabled ? "opacity-60" : ""}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${
                      isEnabled ? "bg-primary/20" : "bg-surface"
                    }`}>
                      <IconComponent className={`w-6 h-6 ${
                        isEnabled ? "text-primary" : "text-textSecondary"
                      }`} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-textPrimary">
                        {moduleLabels[moduleKey]}
                      </h4>
                      <p className="text-sm text-textSecondary mt-1">
                        {moduleDescriptions[moduleKey]}
                      </p>
                      <div className="mt-2">
                        <JBadge variant={isEnabled ? "success" : "secondary"} size="sm">
                          {isEnabled ? "Enabled" : "Disabled"}
                        </JBadge>
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => handleToggle(moduleKey)}
                  />
                </div>
              </JCard>
            </SlideUp>
          );
        })}
      </div>
    </PageShell>
  );
};

export default AdminModules;