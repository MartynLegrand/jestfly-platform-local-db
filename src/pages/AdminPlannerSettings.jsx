import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, MessageCircle, Bot, Zap, Calendar, Bell,
  ChevronRight, Shield, Database, Webhook
} from 'lucide-react';
import { cn } from "@/lib/utils";
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import WhatsAppBotConfig from "@/components/planner/WhatsAppBotConfig";

const SETTINGS_SECTIONS = [
  {
    id: 'whatsapp',
    label: 'WhatsApp Bot',
    icon: MessageCircle,
    description: 'Configure o assistente de planejamento no WhatsApp',
    color: 'text-green-400'
  },
  {
    id: 'automations',
    label: 'Automações',
    icon: Zap,
    description: 'Configure fluxos automáticos e webhooks',
    color: 'text-amber-400'
  },
  {
    id: 'integrations',
    label: 'Integrações',
    icon: Webhook,
    description: 'Conecte calendários, APIs e serviços externos',
    color: 'text-blue-400'
  },
  {
    id: 'notifications',
    label: 'Notificações',
    icon: Bell,
    description: 'Configure alertas e lembretes',
    color: 'text-purple-400'
  },
];

export default function AdminPlannerSettings() {
  const [activeSection, setActiveSection] = useState('whatsapp');

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'whatsapp':
        return <WhatsAppBotConfig />;
      
      case 'automations':
        return (
          <div className="space-y-6">
            <GlassCard padding="default">
              <div className="flex items-center gap-3 mb-4">
                <Zap className="w-5 h-5 text-amber-400" />
                <h3 className="font-medium text-white">Fluxos Agendados</h3>
              </div>
              <p className="text-sm text-gray-400">
                Configure fluxos para executar automaticamente em horários específicos.
              </p>
              <div className="mt-4 p-4 rounded-xl bg-gray-800/50 border border-gray-700 text-center">
                <p className="text-gray-500 text-sm">Nenhum fluxo agendado</p>
              </div>
            </GlassCard>

            <GlassCard padding="default">
              <div className="flex items-center gap-3 mb-4">
                <Webhook className="w-5 h-5 text-cyan-400" />
                <h3 className="font-medium text-white">Webhooks</h3>
              </div>
              <p className="text-sm text-gray-400">
                Receba dados de outros sistemas para iniciar fluxos automaticamente.
              </p>
              <div className="mt-4 p-4 rounded-xl bg-gray-800/50 border border-gray-700 text-center">
                <p className="text-gray-500 text-sm">Nenhum webhook configurado</p>
              </div>
            </GlassCard>
          </div>
        );
      
      case 'integrations':
        return (
          <div className="space-y-6">
            <GlassCard padding="default">
              <div className="flex items-center gap-3 mb-4">
                <Calendar className="w-5 h-5 text-blue-400" />
                <h3 className="font-medium text-white">Google Calendar</h3>
                <span className="ml-auto px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs">
                  Conectado
                </span>
              </div>
              <p className="text-sm text-gray-400">
                Sincronize eventos do calendário com seus fluxos.
              </p>
            </GlassCard>

            <GlassCard padding="default">
              <div className="flex items-center gap-3 mb-4">
                <Database className="w-5 h-5 text-purple-400" />
                <h3 className="font-medium text-white">APIs Externas</h3>
              </div>
              <p className="text-sm text-gray-400">
                Configure conexões com APIs de terceiros para usar nos seus fluxos.
              </p>
              <div className="mt-4 p-4 rounded-xl bg-gray-800/50 border border-gray-700 text-center">
                <p className="text-gray-500 text-sm">Nenhuma API configurada</p>
              </div>
            </GlassCard>
          </div>
        );
      
      case 'notifications':
        return (
          <GlassCard padding="default">
            <div className="flex items-center gap-3 mb-4">
              <Bell className="w-5 h-5 text-purple-400" />
              <h3 className="font-medium text-white">Configurações de Notificação</h3>
            </div>
            <p className="text-sm text-gray-400 mb-4">
              Defina quando e como receber alertas sobre seus fluxos.
            </p>
            <div className="space-y-3">
              {[
                { label: 'Fluxo iniciado', enabled: true },
                { label: 'Fluxo concluído', enabled: true },
                { label: 'Erro em fluxo', enabled: true },
                { label: 'Nota criada automaticamente', enabled: false },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-300">{item.label}</span>
                  <div className={cn(
                    "w-10 h-6 rounded-full p-1 cursor-pointer transition-colors",
                    item.enabled ? "bg-primary" : "bg-gray-700"
                  )}>
                    <div className={cn(
                      "w-4 h-4 rounded-full bg-white transition-transform",
                      item.enabled && "translate-x-4"
                    )} />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        );
      
      default:
        return null;
    }
  };

  return (
    <PageShell
      title="Configurações do Planner"
      subtitle="Gerencie automações, integrações e o assistente WhatsApp"
    >
      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-2">
          {SETTINGS_SECTIONS.map(section => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left",
                activeSection === section.id
                  ? "bg-primary/20 border border-primary/30"
                  : "bg-gray-800/50 border border-gray-800 hover:border-gray-700"
              )}
            >
              <section.icon className={cn("w-5 h-5", section.color)} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{section.label}</p>
                <p className="text-xs text-gray-500 truncate">{section.description}</p>
              </div>
              <ChevronRight className={cn(
                "w-4 h-4 text-gray-500 transition-transform",
                activeSection === section.id && "text-primary rotate-90"
              )} />
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {renderSectionContent()}
          </motion.div>
        </div>
      </div>
    </PageShell>
  );
}