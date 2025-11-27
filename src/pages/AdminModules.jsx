import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { 
  LayoutGrid, Store, Users, Calendar, Gift, 
  FileText, Radio, Send, Save, RefreshCw, Zap
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { AuditService } from "@/components/services/AuditService";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

const moduleConfig = [
  { key: 'store', icon: Store, label: 'Store', desc: 'Marketplace e loja de produtos', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  { key: 'community', icon: Users, label: 'Community', desc: 'Posts, interações e feed social', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { key: 'bookings', icon: Calendar, label: 'Bookings', desc: 'Sistema de agendamento', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { key: 'airdrop', icon: Gift, label: 'Airdrop', desc: 'Campanhas de recompensas', color: 'text-amber-400', bg: 'bg-amber-500/20' },
  { key: 'planner', icon: LayoutGrid, label: 'Planner', desc: 'Visual workflow builder', color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
  { key: 'live_stream', icon: Radio, label: 'Live Stream', desc: 'Transmissões ao vivo', color: 'text-pink-400', bg: 'bg-pink-500/20' },
  { key: 'demo_submission', icon: Send, label: 'Demo Submission', desc: 'Portal de demos', color: 'text-orange-400', bg: 'bg-orange-500/20' },
  { key: 'press_kit', icon: FileText, label: 'Press Kit', desc: 'Assets e mídia', color: 'text-gray-400', bg: 'bg-gray-500/20' },
];

const defaultModules = {
  store: true, community: true, bookings: true, airdrop: true,
  planner: true, live_stream: false, demo_submission: true, press_kit: true
};

const AdminModules = () => {
  const queryClient = useQueryClient();
  const [modules, setModules] = useState(defaultModules);
  const [hasChanges, setHasChanges] = useState(false);

  const { data: configData } = useQuery({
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
      let result;
      if (configData) {
        result = await base44.entities.PlatformConfig.update(configData.id, { modules: newModules });
      } else {
        result = await base44.entities.PlatformConfig.create({ config_key: 'main', modules: newModules });
      }
      await AuditService.logConfigChange('PlatformConfig.modules', modules, newModules);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platformConfig'] });
      setHasChanges(false);
      toast.success("Configurações salvas!");
    },
  });

  const handleToggle = (key) => {
    setModules(prev => ({ ...prev, [key]: !prev[key] }));
    setHasChanges(true);
  };

  const enabledCount = Object.values(modules).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Zap}
          title="Módulos da Plataforma"
          subtitle={`${enabledCount} de ${moduleConfig.length} módulos ativos`}
          gradient="from-emerald-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
          action={
            hasChanges && (
              <div className="flex gap-2">
                <JButton variant="ghost" size="sm" onClick={() => { setModules(configData?.modules || defaultModules); setHasChanges(false); }}>
                  <RefreshCw className="w-4 h-4" />
                </JButton>
                <JButton size="sm" onClick={() => saveMutation.mutate(modules)} glow>
                  <Save className="w-4 h-4 mr-1" />
                  Salvar
                </JButton>
              </div>
            )
          }
        />

        {/* Summary */}
        <GlassCard padding="default">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex -space-x-2">
                {moduleConfig.filter(m => modules[m.key]).slice(0, 5).map(m => (
                  <div key={m.key} className={cn("w-8 h-8 rounded-full flex items-center justify-center border-2 border-[#050509]", m.bg)}>
                    <m.icon className={cn("w-4 h-4", m.color)} />
                  </div>
                ))}
              </div>
              <div>
                <p className="text-white font-medium">{enabledCount} módulos ativos</p>
                <p className="text-xs text-gray-500">{moduleConfig.length - enabledCount} desativados</p>
              </div>
            </div>
            <JBadge variant={enabledCount === moduleConfig.length ? "success" : "secondary"} size="lg">
              {Math.round((enabledCount / moduleConfig.length) * 100)}%
            </JBadge>
          </div>
        </GlassCard>

        {/* Modules Grid */}
        <div className="grid sm:grid-cols-2 gap-4">
          {moduleConfig.map((mod) => {
            const isEnabled = modules[mod.key];
            return (
              <GlassCard 
                key={mod.key} 
                padding="default"
                hover 
                glow={isEnabled}
                glowColor={mod.color.includes('emerald') ? 'green' : mod.color.includes('blue') ? 'blue' : mod.color.includes('purple') ? 'purple' : mod.color.includes('amber') ? 'amber' : 'purple'}
                className={cn(!isEnabled && "opacity-50")}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", mod.bg)}>
                      <mod.icon className={cn("w-5 h-5", mod.color)} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">{mod.label}</h4>
                      <p className="text-sm text-gray-400 mt-0.5">{mod.desc}</p>
                      <JBadge variant={isEnabled ? "success" : "secondary"} size="sm" className="mt-2">
                        {isEnabled ? "Ativo" : "Desativado"}
                      </JBadge>
                    </div>
                  </div>
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => handleToggle(mod.key)}
                  />
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminModules;