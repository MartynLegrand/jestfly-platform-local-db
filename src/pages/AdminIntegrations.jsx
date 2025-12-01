import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  Plug, Check, AlertCircle, ExternalLink, Settings,
  Webhook, Database, Mail, CreditCard, MessageSquare as MessageSquareIcon,
  Music, Video, Cloud, Lock, RefreshCw, Bot
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JSwitch from "@/components/ui/JSwitch";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";
import WhatsAppBotConfig from "@/components/planner/WhatsAppBotConfig";
import { base44 } from "@/api/base44Client";

// Base44 Core integrations that are always available
const coreIntegrations = [
  {
    id: "invoke_llm",
    name: "InvokeLLM",
    description: "AI text generation with optional web context",
    icon: MessageSquareIcon,
    category: "ai",
    status: "connected",
    isCore: true
  },
  {
    id: "send_email",
    name: "SendEmail",
    description: "Send transactional and marketing emails",
    icon: Mail,
    category: "communication",
    status: "connected",
    isCore: true
  },
  {
    id: "upload_file",
    name: "UploadFile",
    description: "Upload and store files publicly",
    icon: Cloud,
    category: "storage",
    status: "connected",
    isCore: true
  },
  {
    id: "generate_image",
    name: "GenerateImage",
    description: "AI image generation from text prompts",
    icon: Video,
    category: "ai",
    status: "connected",
    isCore: true
  },
  {
    id: "extract_data",
    name: "ExtractDataFromUploadedFile",
    description: "Extract structured data from CSV, PDF, images",
    icon: Database,
    category: "data",
    status: "connected",
    isCore: true
  },
  {
    id: "private_file",
    name: "UploadPrivateFile",
    description: "Upload files with signed URL access",
    icon: Lock,
    category: "storage",
    status: "connected",
    isCore: true
  },
];

const externalIntegrations = [
  {
    id: "stripe",
    name: "Stripe",
    description: "Payment processing for JestCoin purchases",
    icon: CreditCard,
    category: "payments",
    status: "available",
  },
  {
    id: "discord",
    name: "Discord",
    description: "Community notifications and webhooks",
    icon: MessageSquareIcon,
    category: "communication",
    status: "available",
  },
  {
    id: "whatsapp_planner",
    name: "WhatsApp Planner Bot",
    description: "Assistente de planejamento via WhatsApp",
    icon: Bot,
    category: "communication",
    status: "available",
    isSpecial: true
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
    id: "webhook",
    name: "Custom Webhooks",
    description: "Send data to external services",
    icon: Webhook,
    category: "developer",
    status: "available",
  },
];

const integrations = [...coreIntegrations, ...externalIntegrations];

const categories = [
  { id: "all", label: "All" },
  { id: "ai", label: "AI" },
  { id: "storage", label: "Storage" },
  { id: "data", label: "Data" },
  { id: "communication", label: "Communication" },
  { id: "payments", label: "Payments" },
  { id: "media", label: "Media" },
  { id: "developer", label: "Developer" },
];

const AdminIntegrations = () => {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [integrationsState, setIntegrationsState] = useState(
    integrations.reduce((acc, int) => ({ ...acc, [int.id]: int.status === "connected" }), {})
  );
  const [showWhatsAppConfig, setShowWhatsAppConfig] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  const filteredIntegrations = integrations.filter(
    int => categoryFilter === "all" || int.category === categoryFilter
  );

  const handleConnect = (integrationId) => {
    if (integrationId === 'whatsapp_planner') {
      setShowWhatsAppConfig(true);
      const url = base44.agents?.getWhatsAppConnectURL?.('planner_assistant') || '#';
      setWhatsappUrl(url);
    } else {
      toast.success(`Integration connected: ${integrations.find(i => i.id === integrationId)?.name}`);
      setIntegrationsState(prev => ({ ...prev, [integrationId]: true }));
    }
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
                      {integration.isCore && (
                        <JBadge variant="info" size="sm">Core</JBadge>
                      )}
                      <JBadge 
                        variant={isConnected ? "success" : "secondary"} 
                        size="sm"
                      >
                        {isConnected ? "Active" : "Available"}
                      </JBadge>
                    </div>
                    <p className="text-sm text-textSecondary mb-3">{integration.description}</p>
                    
                    {isConnected && integration.lastSync && (
                      <p className="text-xs text-textSecondary mb-3">
                        Last sync: {integration.lastSync}
                      </p>
                    )}

                    <div className="flex items-center gap-2">
                      {integration.isCore ? (
                        <JBadge variant="outline" size="sm">Always Available</JBadge>
                      ) : integration.isSpecial ? (
                        <>
                          <JButton 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleConnect(integration.id)}
                          >
                            <Settings className="h-4 w-4 mr-1" />
                            Configurar
                          </JButton>
                        </>
                      ) : isConnected ? (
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

      {/* WhatsApp Bot Config Modal */}
      {showWhatsAppConfig && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <WhatsAppBotConfig onClose={() => setShowWhatsAppConfig(false)} />
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
};

export default AdminIntegrations;