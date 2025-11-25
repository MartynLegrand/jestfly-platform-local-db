import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  Plug, Check, AlertCircle, ExternalLink, Settings,
  Webhook, Database, Mail, CreditCard, MessageSquare,
  Music, Video, Cloud, Lock, RefreshCw
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JSwitch from "@/components/ui/JSwitch";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";

const integrations = [
  {
    id: "stripe",
    name: "Stripe",
    description: "Payment processing for JestCoin purchases",
    icon: CreditCard,
    category: "payments",
    status: "connected",
    lastSync: "2 hours ago"
  },
  {
    id: "sendgrid",
    name: "SendGrid",
    description: "Email notifications and marketing",
    icon: Mail,
    category: "communication",
    status: "connected",
    lastSync: "30 min ago"
  },
  {
    id: "discord",
    name: "Discord",
    description: "Community notifications and webhooks",
    icon: MessageSquare,
    category: "communication",
    status: "available",
  },
  {
    id: "spotify",
    name: "Spotify",
    description: "Artist profile sync and music data",
    icon: Music,
    category: "media",
    status: "available",
  },
  {
    id: "youtube",
    name: "YouTube",
    description: "Video content and live streaming",
    icon: Video,
    category: "media",
    status: "available",
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    description: "CDN and media storage",
    icon: Cloud,
    category: "infrastructure",
    status: "connected",
    lastSync: "1 hour ago"
  },
  {
    id: "webhook",
    name: "Custom Webhooks",
    description: "Send data to external services",
    icon: Webhook,
    category: "developer",
    status: "available",
  },
  {
    id: "database",
    name: "External Database",
    description: "Sync with external databases",
    icon: Database,
    category: "developer",
    status: "available",
  },
];

const categories = [
  { id: "all", label: "All" },
  { id: "payments", label: "Payments" },
  { id: "communication", label: "Communication" },
  { id: "media", label: "Media" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "developer", label: "Developer" },
];

const AdminIntegrations = () => {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [integrationsState, setIntegrationsState] = useState(
    integrations.reduce((acc, int) => ({ ...acc, [int.id]: int.status === "connected" }), {})
  );

  const filteredIntegrations = integrations.filter(
    int => categoryFilter === "all" || int.category === categoryFilter
  );

  const handleConnect = (integrationId) => {
    toast.success(`Integration connected: ${integrations.find(i => i.id === integrationId)?.name}`);
    setIntegrationsState(prev => ({ ...prev, [integrationId]: true }));
  };

  const handleDisconnect = (integrationId) => {
    toast.info(`Integration disconnected: ${integrations.find(i => i.id === integrationId)?.name}`);
    setIntegrationsState(prev => ({ ...prev, [integrationId]: false }));
  };

  const handleSync = (integrationId) => {
    toast.success(`Syncing ${integrations.find(i => i.id === integrationId)?.name}...`);
  };

  const connectedCount = Object.values(integrationsState).filter(Boolean).length;

  return (
    <PageShell
      title="Integrations"
      subtitle="Connect external services to enhance your platform"
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <JCard className="p-4 text-center">
            <Plug className="h-6 w-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{integrations.length}</p>
            <p className="text-xs text-textSecondary">Available</p>
          </JCard>
          <JCard className="p-4 text-center">
            <Check className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{connectedCount}</p>
            <p className="text-xs text-textSecondary">Connected</p>
          </JCard>
          <JCard className="p-4 text-center">
            <AlertCircle className="h-6 w-6 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">0</p>
            <p className="text-xs text-textSecondary">Issues</p>
          </JCard>
          <JCard className="p-4 text-center">
            <Lock className="h-6 w-6 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">256-bit</p>
            <p className="text-xs text-textSecondary">Encryption</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Category Filter */}
      <SectionBlock>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                categoryFilter === cat.id
                  ? "bg-primary text-white"
                  : "bg-surface border border-borderSubtle text-textSecondary hover:text-textPrimary hover:border-primary/30"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </SectionBlock>

      {/* Integrations Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {filteredIntegrations.map((integration, idx) => {
          const Icon = integration.icon;
          const isConnected = integrationsState[integration.id];

          return (
            <SlideUp key={integration.id} delay={idx * 0.05}>
              <JCard className="p-5">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${isConnected ? "bg-emerald-500/10" : "bg-surface"}`}>
                    <Icon className={`h-6 w-6 ${isConnected ? "text-emerald-400" : "text-textSecondary"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-textPrimary">{integration.name}</h3>
                      <JBadge 
                        variant={isConnected ? "success" : "secondary"} 
                        size="sm"
                      >
                        {isConnected ? "Connected" : "Available"}
                      </JBadge>
                    </div>
                    <p className="text-sm text-textSecondary mb-3">{integration.description}</p>
                    
                    {isConnected && integration.lastSync && (
                      <p className="text-xs text-textSecondary mb-3">
                        Last sync: {integration.lastSync}
                      </p>
                    )}

                    <div className="flex items-center gap-2">
                      {isConnected ? (
                        <>
                          <JButton 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleSync(integration.id)}
                          >
                            <RefreshCw className="h-4 w-4 mr-1" />
                            Sync
                          </JButton>
                          <JButton 
                            variant="ghost" 
                            size="sm"
                          >
                            <Settings className="h-4 w-4 mr-1" />
                            Settings
                          </JButton>
                          <JButton 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleDisconnect(integration.id)}
                          >
                            Disconnect
                          </JButton>
                        </>
                      ) : (
                        <JButton 
                          size="sm"
                          onClick={() => handleConnect(integration.id)}
                        >
                          <Plug className="h-4 w-4 mr-1" />
                          Connect
                        </JButton>
                      )}
                    </div>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          );
        })}
      </div>
    </PageShell>
  );
};

export default AdminIntegrations;