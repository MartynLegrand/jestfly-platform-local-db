import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Brain, Save, RefreshCw, Loader2, Send, Sparkles, 
  Database, Zap, Users, Coins, Trophy, MessageCircle,
  Settings, Eye, Code, BookOpen, ChevronDown, ChevronUp
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { PLATFORM_KNOWLEDGE, generateSystemPrompt, invokeBrain } from "@/components/brain/PlatformBrainService";
import DevLockGate from "@/components/admin/DevLockGate";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const KnowledgeSection = ({ title, icon: Icon, items, color }) => {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div className="border border-borderSubtle rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 bg-surface hover:bg-surfaceAlt transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", color)}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="font-medium text-textPrimary">{title}</span>
          <JBadge variant="secondary" size="sm">{Object.keys(items).length}</JBadge>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-textSecondary" /> : <ChevronDown className="h-4 w-4 text-textSecondary" />}
      </button>
      {expanded && (
        <div className="p-4 border-t border-borderSubtle space-y-2 max-h-64 overflow-y-auto">
          {Object.entries(items).map(([key, value]) => (
            <div key={key} className="p-3 rounded-lg bg-backgroundAlt">
              <p className="font-medium text-textPrimary text-sm">{key}</p>
              <p className="text-xs text-textSecondary">{value.description || JSON.stringify(value)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function AdminBrain() {
  const [testPrompt, setTestPrompt] = useState("");
  const [testContext, setTestContext] = useState("general");
  const [testResponse, setTestResponse] = useState("");
  const [testing, setTesting] = useState(false);
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [customInstructions, setCustomInstructions] = useState("");
  const queryClient = useQueryClient();

  // Fetch brain config
  const { data: brainConfigs = [] } = useQuery({
    queryKey: ['brain-config'],
    queryFn: () => base44.entities.PlatformBrain.list(),
  });
  const brainConfig = brainConfigs[0];

  // Fetch platform stats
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

  // Save brain config
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (brainConfig) {
        return base44.entities.PlatformBrain.update(brainConfig.id, data);
      }
      return base44.entities.PlatformBrain.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['brain-config']);
      toast.success("Configuração salva!");
    },
  });

  // Test brain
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
    { value: "general", label: "Geral" },
    { value: "planner", label: "Planner" },
    { value: "changelog", label: "Changelog" },
    { value: "nft", label: "NFT" },
    { value: "wallet", label: "Carteira" },
    { value: "community", label: "Comunidade" },
    { value: "admin", label: "Admin" },
  ];

  return (
    <DevLockGate title="Dev Lock - JestBrain AI">
    <PageShell
      title="JestBrain AI"
      subtitle="Cérebro central da plataforma"
      actions={
        <JButton variant="outline" onClick={() => queryClient.invalidateQueries(['brain-config', 'brain-stats'])}>
          <RefreshCw className="h-4 w-4" />
        </JButton>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Config */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="test" className="space-y-4">
            <TabsList className="bg-surface border border-borderSubtle">
              <TabsTrigger value="test" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <MessageCircle className="h-4 w-4 mr-2" />
                Testar
              </TabsTrigger>
              <TabsTrigger value="knowledge" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <BookOpen className="h-4 w-4 mr-2" />
                Conhecimento
              </TabsTrigger>
              <TabsTrigger value="config" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Settings className="h-4 w-4 mr-2" />
                Configuração
              </TabsTrigger>
              <TabsTrigger value="prompt" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Code className="h-4 w-4 mr-2" />
                System Prompt
              </TabsTrigger>
            </TabsList>

            {/* Test Tab */}
            <TabsContent value="test">
              <JCard className="p-6">
                <JCardHeader>
                  <JCardTitle>Testar o Brain</JCardTitle>
                  <JCardDescription>Envie uma pergunta para testar as respostas</JCardDescription>
                </JCardHeader>
                <JCardContent className="space-y-4">
                  <div className="flex gap-2 flex-wrap">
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
                  
                  <div>
                    <Label>Pergunta</Label>
                    <div className="flex gap-2 mt-1">
                      <Textarea
                        value={testPrompt}
                        onChange={(e) => setTestPrompt(e.target.value)}
                        placeholder="Digite uma pergunta para o Brain..."
                        rows={3}
                        className="flex-1"
                      />
                    </div>
                  </div>

                  <JButton onClick={handleTest} disabled={testing || !testPrompt.trim()} className="w-full">
                    {testing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                    Enviar
                  </JButton>

                  {testResponse && (
                    <div className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                      <p className="text-xs text-textSecondary mb-2">Resposta:</p>
                      <p className="text-sm text-textPrimary whitespace-pre-wrap">{testResponse}</p>
                    </div>
                  )}
                </JCardContent>
              </JCard>
            </TabsContent>

            {/* Knowledge Tab */}
            <TabsContent value="knowledge">
              <div className="space-y-4">
                <KnowledgeSection
                  title="Entidades"
                  icon={Database}
                  items={PLATFORM_KNOWLEDGE.entities}
                  color="bg-blue-500/10 text-blue-400"
                />
                <KnowledgeSection
                  title="Features"
                  icon={Zap}
                  items={PLATFORM_KNOWLEDGE.features}
                  color="bg-emerald-500/10 text-emerald-400"
                />
                <KnowledgeSection
                  title="Economia"
                  icon={Coins}
                  items={PLATFORM_KNOWLEDGE.economy}
                  color="bg-amber-500/10 text-amber-400"
                />
              </div>
            </TabsContent>

            {/* Config Tab */}
            <TabsContent value="config">
              <JCard className="p-6">
                <JCardHeader>
                  <JCardTitle>Configurações do Brain</JCardTitle>
                </JCardHeader>
                <JCardContent className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-backgroundAlt rounded-lg">
                    <div>
                      <p className="font-medium text-textPrimary">Brain Ativo</p>
                      <p className="text-sm text-textSecondary">Habilita o assistente em toda plataforma</p>
                    </div>
                    <Switch checked={brainConfig?.is_active !== false} />
                  </div>

                  <div>
                    <Label>Instruções Customizadas</Label>
                    <Textarea
                      value={customInstructions}
                      onChange={(e) => setCustomInstructions(e.target.value)}
                      placeholder="Adicione instruções específicas para o Brain..."
                      rows={4}
                      className="mt-1"
                    />
                    <p className="text-xs text-textSecondary mt-1">
                      Estas instruções serão adicionadas ao prompt base em todos os contextos
                    </p>
                  </div>

                  <JButton onClick={() => saveMutation.mutate({ custom_instructions: customInstructions })}>
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Configurações
                  </JButton>
                </JCardContent>
              </JCard>
            </TabsContent>

            {/* System Prompt Tab */}
            <TabsContent value="prompt">
              <JCard className="p-6">
                <JCardHeader>
                  <JCardTitle>System Prompt Atual</JCardTitle>
                  <JCardDescription>Prompt base usado pelo Brain</JCardDescription>
                </JCardHeader>
                <JCardContent>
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
                  <pre className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle text-xs text-textSecondary overflow-auto max-h-96 whitespace-pre-wrap">
                    {generateSystemPrompt(testContext, customInstructions)}
                  </pre>
                </JCardContent>
              </JCard>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Stats */}
          <SlideUp>
            <JCard className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-5 w-5 text-primary" />
                <h4 className="font-semibold text-textPrimary">Status do Brain</h4>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                  <span className="text-textSecondary">Status</span>
                  <JBadge variant="success">Online</JBadge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                  <span className="text-textSecondary">Contextos</span>
                  <span className="text-textPrimary">{contexts.length}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                  <span className="text-textSecondary">Entidades</span>
                  <span className="text-textPrimary">{Object.keys(PLATFORM_KNOWLEDGE.entities).length}</span>
                </div>
              </div>
            </JCard>
          </SlideUp>

          {/* Platform Stats */}
          <JCard className="p-4">
            <h4 className="font-semibold text-textPrimary mb-4">Dados da Plataforma</h4>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Usuários", value: stats?.users || 0, icon: Users, color: "text-blue-400" },
                { label: "Carteiras", value: stats?.wallets || 0, icon: Coins, color: "text-amber-400" },
                { label: "NFTs", value: stats?.tokens || 0, icon: Sparkles, color: "text-purple-400" },
                { label: "Changelog", value: stats?.entries || 0, icon: BookOpen, color: "text-emerald-400" },
              ].map(stat => (
                <div key={stat.label} className="p-3 rounded-lg bg-backgroundAlt text-center">
                  <stat.icon className={cn("h-5 w-5 mx-auto mb-1", stat.color)} />
                  <p className="text-lg font-bold text-textPrimary">{stat.value}</p>
                  <p className="text-xs text-textSecondary">{stat.label}</p>
                </div>
              ))}
            </div>
          </JCard>

          {/* Quick Info */}
          <JCard className="p-4">
            <h4 className="font-semibold text-textPrimary mb-3">Onde o JestBrain atua</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2 text-textSecondary">
                <Sparkles className="h-4 w-4 text-primary" />
                Ask Copilot (Changelog)
              </li>
              <li className="flex items-center gap-2 text-textSecondary">
                <Sparkles className="h-4 w-4 text-primary" />
                Planner AI (Artistas)
              </li>
              <li className="flex items-center gap-2 text-textSecondary">
                <Sparkles className="h-4 w-4 text-primary" />
                Tooltips Contextuais
              </li>
              <li className="flex items-center gap-2 text-textSecondary">
                <Sparkles className="h-4 w-4 text-primary" />
                Sugestões de Conteúdo
              </li>
            </ul>
          </JCard>
        </div>
      </div>
    </PageShell>
    </DevLockGate>
  );
}