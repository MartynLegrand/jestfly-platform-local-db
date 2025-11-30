import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { 
  MessageCircle, Bot, Copy, Check, Smile, Briefcase, 
  Coffee, Rocket, MinusCircle, Bell, Clock, Globe
} from 'lucide-react';
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const PERSONALITIES = [
  { value: 'friendly', label: 'Amigável', icon: Smile, description: 'Caloroso e acolhedor' },
  { value: 'professional', label: 'Profissional', icon: Briefcase, description: 'Formal e objetivo' },
  { value: 'casual', label: 'Casual', icon: Coffee, description: 'Descontraído e informal' },
  { value: 'motivational', label: 'Motivacional', icon: Rocket, description: 'Inspirador e energético' },
  { value: 'minimalist', label: 'Minimalista', icon: MinusCircle, description: 'Direto ao ponto' },
];

const LANGUAGES = [
  { value: 'pt-BR', label: 'Português (BR)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'es-ES', label: 'Español' },
];

export default function WhatsAppBotConfig() {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [config, setConfig] = useState({
    bot_name: 'Jestfly Planner',
    personality: 'friendly',
    custom_personality_prompt: '',
    greeting_message: 'Olá! Sou seu assistente de planejamento. Como posso ajudar?',
    language: 'pt-BR',
    features_enabled: {
      create_notes: true,
      execute_flows: true,
      check_status: true,
      daily_summary: true,
      reminders: true,
    },
    daily_summary_time: '09:00',
    notification_settings: {
      flow_start: true,
      flow_complete: true,
      flow_error: true,
      new_booking: true,
    },
    is_active: true,
  });

  // Fetch existing config
  const { data: existingConfigs, isLoading } = useQuery({
    queryKey: ['planner-bot-config'],
    queryFn: () => base44.entities.PlannerBotConfig.list('-created_date', 1),
  });

  useEffect(() => {
    if (existingConfigs?.[0]) {
      setConfig(prev => ({ ...prev, ...existingConfigs[0] }));
    }
  }, [existingConfigs]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (existingConfigs?.[0]?.id) {
        return base44.entities.PlannerBotConfig.update(existingConfigs[0].id, data);
      }
      return base44.entities.PlannerBotConfig.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-bot-config']);
      toast.success('Configurações salvas!');
    },
    onError: () => {
      toast.error('Erro ao salvar');
    }
  });

  const handleChange = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleFeatureToggle = (feature) => {
    setConfig(prev => ({
      ...prev,
      features_enabled: {
        ...prev.features_enabled,
        [feature]: !prev.features_enabled?.[feature]
      }
    }));
  };

  const handleNotificationToggle = (setting) => {
    setConfig(prev => ({
      ...prev,
      notification_settings: {
        ...prev.notification_settings,
        [setting]: !prev.notification_settings?.[setting]
      }
    }));
  };

  const handleSave = () => {
    saveMutation.mutate(config);
  };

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
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Connection Card */}
      <GlassCard padding="default">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-green-500/20 border border-green-500/30">
            <MessageCircle className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h3 className="font-medium text-white">Conectar WhatsApp</h3>
            <p className="text-xs text-gray-500">Use o link abaixo para conectar o bot</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <div className="flex-1 p-3 bg-gray-800/50 rounded-lg border border-gray-700 text-sm text-gray-400 truncate">
            {whatsappUrl}
          </div>
          <JButton variant="secondary" onClick={copyLink}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </JButton>
          <JButton onClick={() => window.open(whatsappUrl, '_blank')}>
            Conectar
          </JButton>
        </div>
      </GlassCard>

      {/* Bot Identity */}
      <GlassCard padding="default">
        <div className="flex items-center gap-3 mb-4">
          <Bot className="w-5 h-5 text-primary" />
          <h3 className="font-medium text-white">Identidade do Bot</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Nome do Bot</label>
            <Input
              value={config.bot_name}
              onChange={(e) => handleChange('bot_name', e.target.value)}
              className="bg-gray-800 border-gray-700"
              placeholder="Nome do assistente"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Personalidade</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PERSONALITIES.map(p => (
                <button
                  key={p.value}
                  onClick={() => handleChange('personality', p.value)}
                  className={cn(
                    "flex items-center gap-2 p-3 rounded-xl border transition-all text-left",
                    config.personality === p.value
                      ? "bg-primary/20 border-primary/30"
                      : "bg-gray-800/50 border-gray-700 hover:border-gray-600"
                  )}
                >
                  <p.icon className={cn(
                    "w-4 h-4",
                    config.personality === p.value ? "text-primary" : "text-gray-500"
                  )} />
                  <div>
                    <p className="text-sm font-medium text-white">{p.label}</p>
                    <p className="text-xs text-gray-500">{p.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Mensagem de Boas-vindas</label>
            <Textarea
              value={config.greeting_message}
              onChange={(e) => handleChange('greeting_message', e.target.value)}
              className="bg-gray-800 border-gray-700"
              rows={3}
              placeholder="Olá! Como posso ajudar?"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Idioma</label>
            <div className="flex gap-2">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.value}
                  onClick={() => handleChange('language', lang.value)}
                  className={cn(
                    "px-4 py-2 rounded-lg border text-sm transition-all",
                    config.language === lang.value
                      ? "bg-primary/20 border-primary/30 text-white"
                      : "bg-gray-800/50 border-gray-700 text-gray-400 hover:text-white"
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Features */}
      <GlassCard padding="default">
        <div className="flex items-center gap-3 mb-4">
          <Globe className="w-5 h-5 text-blue-400" />
          <h3 className="font-medium text-white">Funcionalidades</h3>
        </div>

        <div className="space-y-3">
          {[
            { key: 'create_notes', label: 'Criar notas', description: 'Permitir criar notas via chat' },
            { key: 'execute_flows', label: 'Executar fluxos', description: 'Iniciar automações pelo WhatsApp' },
            { key: 'check_status', label: 'Consultar status', description: 'Ver estado de fluxos e tarefas' },
            { key: 'daily_summary', label: 'Resumo diário', description: 'Receber resumo automático' },
            { key: 'reminders', label: 'Lembretes', description: 'Receber lembretes de tarefas' },
          ].map(feature => (
            <div key={feature.key} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm text-white">{feature.label}</p>
                <p className="text-xs text-gray-500">{feature.description}</p>
              </div>
              <Switch
                checked={config.features_enabled?.[feature.key] ?? true}
                onCheckedChange={() => handleFeatureToggle(feature.key)}
              />
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Notifications */}
      <GlassCard padding="default">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-5 h-5 text-amber-400" />
          <h3 className="font-medium text-white">Notificações</h3>
        </div>

        <div className="space-y-3">
          {[
            { key: 'flow_start', label: 'Fluxo iniciado' },
            { key: 'flow_complete', label: 'Fluxo concluído' },
            { key: 'flow_error', label: 'Erro em fluxo' },
            { key: 'new_booking', label: 'Nova reserva' },
          ].map(setting => (
            <div key={setting.key} className="flex items-center justify-between py-2">
              <p className="text-sm text-gray-300">{setting.label}</p>
              <Switch
                checked={config.notification_settings?.[setting.key] ?? true}
                onCheckedChange={() => handleNotificationToggle(setting.key)}
              />
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-400">Horário do resumo diário</span>
            <Input
              type="time"
              value={config.daily_summary_time}
              onChange={(e) => handleChange('daily_summary_time', e.target.value)}
              className="w-32 bg-gray-800 border-gray-700 ml-auto"
            />
          </div>
        </div>
      </GlassCard>

      {/* Status Toggle */}
      <GlassCard padding="default">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-white">Bot Ativo</p>
            <p className="text-sm text-gray-500">Ativar ou desativar o assistente</p>
          </div>
          <Switch
            checked={config.is_active}
            onCheckedChange={(v) => handleChange('is_active', v)}
          />
        </div>
      </GlassCard>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <JButton variant="secondary" onClick={() => queryClient.invalidateQueries(['planner-bot-config'])}>
          Cancelar
        </JButton>
        <JButton onClick={handleSave} disabled={saveMutation.isPending}>
          {saveMutation.isPending ? 'Salvando...' : 'Salvar Configurações'}
        </JButton>
      </div>
    </div>
  );
}