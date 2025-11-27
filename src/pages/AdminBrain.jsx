import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Brain, Save, Send, Sparkles, Database, Zap, Users, Coins, 
  MessageCircle, Settings, Code, BookOpen, ChevronDown, ChevronUp,
  Loader2, Activity, Cpu, Globe
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PLATFORM_KNOWLEDGE, generateSystemPrompt, invokeBrain } from "@/components/brain/PlatformBrainService";
import DevLockGate from "@/components/admin/DevLockGate";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

const KnowledgeSection = ({ title, icon: Icon, items, color }) => {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <GlassCard padding="none" className="overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", color)}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="font-medium text-white">{title}</span>
          <JBadge variant="secondary" size="sm">{Object.keys(items).length}</JBadge>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-2 max-h-64 overflow-y-auto border-t border-white/5">
          {Object.entries(items).map(([key, value]) => (
            <div key={key} className="p-3 rounded-lg bg-white/5 mt-3">
              <p className="font-medium text-white text-sm">{key}</p>
              <p className="text-xs text-gray-400 mt-1">{value.description || JSON.stringify(value)}</p>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
};

export default function AdminBrain() {
  const [testPrompt, setTestPrompt] = useState("");
  const [testContext, setTestContext] = useState("general");
  const [testResponse, setTestResponse] = useState("");
  const [testing, setTesting] = useState(false);
  const [customInstructions, setCustomInstructions] = useState("");
  const queryClient = useQueryClient();

  const { data: brainConfigs = [] } = useQuery({
    queryKey: ['brain-config'],
    queryFn: () => base44.entities.PlatformBrain.list(),
  });
  const brainConfig = brainConfigs[0];

  const { data: stats } = useQuery({
    queryKey: ['brain-stats'],
    queryFn: async () => {
      const [users, profiles, wallets, tokens, entries] = await Promise.all([
        base44.entities.User.list(),
        base44.entities.Profile.list(),
        base44.entities.Wallet.list(),
        base44.entities.JestToken.list(),
        base44.entities.ChangelogEntry.list(),
      ]);
      return {
        users: users.length,
        profiles: profiles.length,
        wallets: wallets.length,
        tokens: tokens.length,
        entries: entries.length,
      };
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      let result;
      if (brainConfig) {
        result = await base44.entities.PlatformBrain.update(brainConfig.id, data);
        await AuditService.logEntityUpdate('PlatformBrain', brainConfig.id, data);
      } else {
        result = await base44.entities.PlatformBrain.create(data);
        await AuditService.logEntityCreate('PlatformBrain', result.id, data);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['brain-config']);
      toast.success("Configuração salva!");
    },
  });

  const handleTest = async () => {
    if (!testPrompt.trim()) return;
    setTesting(true);
    try {
      const response = await invokeBrain(testPrompt, testContext, { customInstructions });
      setTestResponse(response);
    } catch (err) {
      toast.error("Erro ao testar o Brain");
    }
    setTesting(false);
  };

  const contexts = [
    { value: "general", label: "Geral", icon: Globe },
    { value: "planner", label: "Planner", icon: Zap },
    { value: "nft", label: "NFT", icon: Sparkles },
    { value: "wallet", label: "Carteira", icon: Coins },
    { value: "admin", label: "Admin", icon: Settings },
  ];

  return (
    <DevLockGate title="Dev Lock - JestBrain AI">
      <div className="min-h-screen bg-[#050509] p-4 md:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <GlassBanner
            icon={Brain}
            title="JestBrain AI"
            subtitle="Cérebro central da plataforma com IA integrada"
            gradient="from-cyan-500/20 via-purple-500/10 to-transparent"
            iconColor="text-cyan-400"
            iconBg="bg-cyan-500/20"
          />

          {/* Status Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <GlassCard padding="default">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-emerald-400" />
                <div>
                  <p className="text-lg font-bold text-white">Online</p>
                  <p className="text-xs text-gray-500">Status</p>
                </div>
              </div>
            </GlassCard>
            {[
              { label: 'Usuários', value: stats?.users || 0, icon: Users, color: 'text-blue-400' },
              { label: 'NFTs', value: stats?.tokens || 0, icon: Sparkles, color: 'text-purple-400' },
              { label: 'Carteiras', value: stats?.wallets || 0, icon: Coins, color: 'text-amber-400' },
              { label: 'Contextos', value: contexts.length, icon: Cpu, color: 'text-cyan-400' },
            ].map((stat, i) => (
              <GlassCard key={i} padding="default">
                <div className="flex items-center gap-3">
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                  <div>
                    <p className="text-lg font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Tabs defaultValue="test" className="space-y-4">
                <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl w-full flex">
                  <TabsTrigger value="test" className="flex-1 data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Testar
                  </TabsTrigger>
                  <TabsTrigger value="knowledge" className="flex-1 data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Conhecimento
                  </TabsTrigger>
                  <TabsTrigger value="config" className="flex-1 data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
                    <Settings className="h-4 w-4 mr-2" />
                    Config
                  </TabsTrigger>
                  <TabsTrigger value="prompt" className="flex-1 data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
                    <Code className="h-4 w-4 mr-2" />
                    Prompt
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="test">
                  <GlassCard padding="lg">
                    <h3 className="font-semibold text-white mb-4">Testar o Brain</h3>
                    
                    <div className="flex gap-2 flex-wrap mb-4">
                      {contexts.map(ctx => (
                        <JButton
                          key={ctx.value}
                          variant={testContext === ctx.value ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setTestContext(ctx.value)}
                          className="gap-1.5"
                        >
                          <ctx.icon className="w-3.5 h-3.5" />
                          {ctx.label}
                        </JButton>
                      ))}
                    </div>
                    
                    <Textarea
                      value={testPrompt}
                      onChange={(e) => setTestPrompt(e.target.value)}
                      placeholder="Digite uma pergunta para o Brain..."
                      rows={3}
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 mb-4"
                    />

                    <JButton onClick={handleTest} disabled={testing || !testPrompt.trim()} className="w-full" glow>
                      {testing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                      Enviar
                    </JButton>

                    {testResponse && (
                      <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10">
                        <p className="text-xs text-gray-500 mb-2">Resposta:</p>
                        <p className="text-sm text-white whitespace-pre-wrap">{testResponse}</p>
                      </div>
                    )}
                  </GlassCard>
                </TabsContent>

                <TabsContent value="knowledge">
                  <div className="space-y-3">
                    <KnowledgeSection
                      title="Entidades"
                      icon={Database}
                      items={PLATFORM_KNOWLEDGE.entities}
                      color="bg-blue-500/20 text-blue-400"
                    />
                    <KnowledgeSection
                      title="Features"
                      icon={Zap}
                      items={PLATFORM_KNOWLEDGE.features}
                      color="bg-emerald-500/20 text-emerald-400"
                    />
                    <KnowledgeSection
                      title="Economia"
                      icon={Coins}
                      items={PLATFORM_KNOWLEDGE.economy}
                      color="bg-amber-500/20 text-amber-400"
                    />
                  </div>
                </TabsContent>

                <TabsContent value="config">
                  <GlassCard padding="lg">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl mb-6">
                      <div>
                        <p className="font-medium text-white">Brain Ativo</p>
                        <p className="text-sm text-gray-400">Habilita o assistente em toda plataforma</p>
                      </div>
                      <Switch checked={brainConfig?.is_active !== false} />
                    </div>

                    <div className="mb-6">
                      <Label className="text-gray-400 mb-2 block">Instruções Customizadas</Label>
                      <Textarea
                        value={customInstructions}
                        onChange={(e) => setCustomInstructions(e.target.value)}
                        placeholder="Adicione instruções específicas para o Brain..."
                        rows={4}
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                      />
                    </div>

                    <JButton onClick={() => saveMutation.mutate({ custom_instructions: customInstructions })} glow>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Configurações
                    </JButton>
                  </GlassCard>
                </TabsContent>

                <TabsContent value="prompt">
                  <GlassCard padding="lg">
                    <h3 className="font-semibold text-white mb-4">System Prompt Atual</h3>
                    <div className="flex gap-2 mb-4 flex-wrap">
                      {contexts.map(ctx => (
                        <JButton
                          key={ctx.value}
                          variant={testContext === ctx.value ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setTestContext(ctx.value)}
                        >
                          {ctx.label}
                        </JButton>
                      ))}
                    </div>
                    <pre className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-400 overflow-auto max-h-80 whitespace-pre-wrap">
                      {generateSystemPrompt(testContext, customInstructions)}
                    </pre>
                  </GlassCard>
                </TabsContent>
              </Tabs>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <GlassCard padding="default">
                <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Onde o JestBrain atua
                </h4>
                <ul className="space-y-3">
                  {[
                    'Ask Copilot (Changelog)',
                    'Planner AI (Artistas)',
                    'Tooltips Contextuais',
                    'Sugestões de Conteúdo',
                    'Análise de Dados',
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </div>
          </div>
        </div>
      </div>
    </DevLockGate>
  );
}