import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { 
  MessageCircle, Bot, Settings, Bell, Clock, Save, Loader2,
  Smartphone, Link2, Copy, Check, ExternalLink, Sparkles,
  Volume2, VolumeX, Sun, Moon, Globe, Zap
} from 'lucide-react';
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

const PERSONALITY_OPTIONS = [
  { value: 'friendly', label: 'Amigável', emoji: '😊', description: 'Tom casual e acolhedor' },
  { value: 'professional', label: 'Profissional', emoji: '💼', description: 'Formal e direto ao ponto' },
  { value: 'casual', label: 'Casual', emoji: '🎉', description: 'Descontraído com gírias' },
  { value: 'motivational', label: 'Motivacional', emoji: '🚀', description: 'Encorajador e positivo' },
  { value: 'minimalist', label: 'Minimalista', emoji: '🎯', description: 'Respostas curtas e objetivas' },
];

const LANGUAGE_OPTIONS = [
  { value: 'pt-BR', label: 'Português (BR)', flag: '🇧🇷' },
  { value: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { value: 'es-ES', label: 'Español', flag: '🇪🇸' },
];

export default function WhatsAppBotConfig({ onClose }) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);

  // Fetch existing config
  const { data: configs = [], isLoading } = useQuery({
    queryKey: ['planner-bot-config'],
    queryFn: () => base44.entities.PlannerBotConfig.list('-created_date', 1),
  });

  const existingConfig = configs[0];
  
  const [config, setConfig] = useState({
    bot_name: existingConfig?.bot_name || 'Jestfly Planner',
    personality: existingConfig?.personality || 'friendly',
    custom_personality_prompt: existingConfig?.custom_personality_prompt || '',
    greeting_message: existingConfig?.greeting_message || 'Olá! Sou seu assistente de planejamento. Como posso ajudar?',
    language: existingConfig?.language || 'pt-BR',
    features_enabled: existingConfig?.features_enabled || {
      create_notes: true,
      execute_flows: true,
      check_status: true,
      daily_summary: true,
      reminders: true
    },
    daily_summary_time: existingConfig?.daily_summary_time || '09:00',
    notification_settings: existingConfig?.notification_settings || {
      flow_start: true,
      flow_complete: true,
      flow_error: true,
      new_booking: true
    },
    is_active: existingConfig?.is_active ?? true
  });

  // Update local state when data loads
  React.useEffect(() => {
    if (existingConfig) {
      setConfig({
        bot_name: existingConfig.bot_name || 'Jestfly Planner',
        personality: existingConfig.personality || 'friendly',
        custom_personality_prompt: existingConfig.custom_personality_prompt || '',
        greeting_message: existingConfig.greeting_message || 'Olá! Sou seu assistente de planejamento. Como posso ajudar?',
        language: existingConfig.language || 'pt-BR',
        features_enabled: existingConfig.features_enabled || {
          create_notes: true,
          execute_flows: true,
          check_status: true,
          daily_summary: true,
          reminders: true
        },
        daily_summary_time: existingConfig.daily_summary_time || '09:00',
        notification_settings: existingConfig.notification_settings || {
          flow_start: true,
          flow_complete: true,
          flow_error: true,
          new_booking: true
        },
        is_active: existingConfig.is_active ?? true
      });
    }
  }, [existingConfig]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (existingConfig?.id) {
        return base44.entities.PlannerBotConfig.update(existingConfig.id, data);
      } else {
        return base44.entities.PlannerBotConfig.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-bot-config']);
      toast.success('Configurações salvas!');
    },
    onError: (err) => {
      toast.error('Erro ao salvar: ' + err.message);
    }
  });

  const handleSave = () => {
    saveMutation.mutate(config);
  };

  const updateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateFeature = (key, value) => {
    setConfig(prev => ({
      ...prev,
      features_enabled: { ...prev.features_enabled, [key]: value }
    }));
  };

  const updateNotification = (key, value) => {
    setConfig(prev => ({
      ...prev,
      notification_settings: { ...prev.notification_settings, [key]: value }
    }));
  };

  // WhatsApp connection URL
  const whatsappUrl = base44.agents?.getWhatsAppConnectURL?.('planner_assistant') || '#';

  const copyLink = () => {
    navigator.clipboard.writeText(whatsappUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Link copiado!');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-green-500/20 border border-green-500/30">
            <MessageCircle className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">WhatsApp Bot</h2>
            <p className="text-sm text-gray-400">Configure seu assistente de planejamento</p>
          </div>
        </div>
        
        <JBadge variant={config.is_active ? "success" : "secondary"}>
          {config.is_active ? 'Ativo' : 'Desativado'}
        </JBadge>
      </div>

      {/* Connection Card */}
      <GlassCard padding="default" className="border-green-500/20">
        <div className="flex items-center gap-4">
          <div className="p-4 rounded-xl bg-green-500/10">
            <Smartphone className="w-8 h-8 text-green-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-white mb-1">Conectar ao WhatsApp</h3>
            <p className="text-sm text-gray-400 mb-3">
              Clique no botão para conectar seu WhatsApp ao assistente
            </p>
            <div className="flex items-center gap-2">
              <JButton 
                variant="success" 
                size="sm"
                onClick={() => window.open(whatsappUrl, '_blank')}
              >
                <MessageCircle className="w-4 h-4 mr-1.5" />
                Conectar WhatsApp
              </JButton>
              <JButton variant="ghost" size="sm" onClick={copyLink}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </JButton>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Bot Identity */}
      <GlassCard padding="default">
        <div className="flex items-center gap-2 mb-4">
          <Bot className="w-5 h-5 text-primary" />
          <h3 className="font-medium text-white">Identidade do Bot</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Nome do Bot</label>
            <Input
              value={config.bot_name}
              onChange={(e) => updateConfig('bot_name', e.target.value)}
              placeholder="Jestfly Planner"
              className="bg-gray-800 border-gray-700"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Personalidade</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PERSONALITY_OPTIONS.map(option => (
                <button
                  key={option.value}
                  onClick={() => updateConfig('personality', option.value)}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all",
                    config.personality === option.value
                      ? "bg-primary/20 border-primary/50"
                      : "bg-gray-800/50 border-gray-700 hover:border-gray-600"
                  )}
                >
                  <span className="text-xl mb-1 block">{option.emoji}</span>
                  <span className="text-sm font-medium text-white block">{option.label}</span>
                  <span className="text-xs text-gray-500">{option.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">
              Personalidade Customizada (opcional)
            </label>
            <Textarea
              value={config.custom_personality_prompt}
              onChange={(e) => updateConfig('custom_personality_prompt', e.target.value)}
              placeholder="Ex: Você é um assistente criativo que usa metáforas musicais para explicar conceitos..."
              className="bg-gray-800 border-gray-700"
              rows={3}
            />
            <p className="text-xs text-gray-500 mt-1">
              Adicione instruções extras para personalizar ainda mais as respostas
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Mensagem de Boas-vindas</label>
            <Textarea
              value={config.greeting_message}
              onChange={(e) => updateConfig('greeting_message', e.target.value)}
              placeholder="Olá! Sou seu assistente..."
              className="bg-gray-800 border-gray-700"
              rows={3}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Idioma</label>
            <div className="flex gap-2">
              {LANGUAGE_OPTIONS.map(option => (
                <button
                  key={option.value}
                  onClick={() => updateConfig('language', option.value)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all",
                    config.language === option.value
                      ? "bg-primary/20 border-primary/50"
                      : "bg-gray-800/50 border-gray-700 hover:border-gray-600"
                  )}
                >
                  <span>{option.flag}</span>
                  <span className="text-sm text-white">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Features */}
      <GlassCard padding="default">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-amber-400" />
          <h3 className="font-medium text-white">Funcionalidades</h3>
        </div>

        <div className="space-y-3">
          {[
            { key: 'create_notes', label: 'Criar Notas', desc: 'Permite criar notas via WhatsApp' },
            { key: 'execute_flows', label: 'Executar Fluxos', desc: 'Permite iniciar fluxos automatizados' },
            { key: 'check_status', label: 'Verificar Status', desc: 'Consultar status de execuções' },
            { key: 'daily_summary', label: 'Resumo Diário', desc: 'Receber resumo diário de atividades' },
            { key: 'reminders', label: 'Lembretes', desc: 'Criar e receber lembretes' },
          ].map(feature => (
            <div key={feature.key} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-white">{feature.label}</p>
                <p className="text-xs text-gray-500">{feature.desc}</p>
              </div>
              <Switch
                checked={config.features_enabled[feature.key]}
                onCheckedChange={(v) => updateFeature(feature.key, v)}
              />
            </div>
          ))}
        </div>

        {config.features_enabled.daily_summary && (
          <div className="mt-4 pt-4 border-t border-gray-800">
            <label className="text-sm font-medium text-gray-300 mb-2 block">
              Horário do Resumo Diário
            </label>
            <Input
              type="time"
              value={config.daily_summary_time}
              onChange={(e) => updateConfig('daily_summary_time', e.target.value)}
              className="bg-gray-800 border-gray-700 w-32"
            />
          </div>
        )}
      </GlassCard>

      {/* Notifications */}
      <GlassCard padding="default">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-5 h-5 text-blue-400" />
          <h3 className="font-medium text-white">Notificações no WhatsApp</h3>
        </div>

        <div className="space-y-3">
          {[
            { key: 'flow_start', label: 'Início de Fluxo', desc: 'Quando um fluxo começar a executar' },
            { key: 'flow_complete', label: 'Fluxo Concluído', desc: 'Quando um fluxo terminar com sucesso' },
            { key: 'flow_error', label: 'Erro em Fluxo', desc: 'Quando um fluxo falhar' },
            { key: 'new_booking', label: 'Nova Reserva', desc: 'Quando receber uma nova reserva' },
          ].map(notif => (
            <div key={notif.key} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-white">{notif.label}</p>
                <p className="text-xs text-gray-500">{notif.desc}</p>
              </div>
              <Switch
                checked={config.notification_settings[notif.key]}
                onCheckedChange={(v) => updateNotification(notif.key, v)}
              />
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Status Toggle */}
      <GlassCard padding="default">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-white">Status do Bot</h3>
            <p className="text-sm text-gray-400">Ativar ou desativar o assistente</p>
          </div>
          <Switch
            checked={config.is_active}
            onCheckedChange={(v) => updateConfig('is_active', v)}
          />
        </div>
      </GlassCard>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        {onClose && (
          <JButton variant="ghost" onClick={onClose}>
            Cancelar
          </JButton>
        )}
        <JButton onClick={handleSave} disabled={saveMutation.isPending}>
          {saveMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          Salvar Configurações
        </JButton>
      </div>
    </div>
  );
}