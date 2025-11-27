import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Bot, Play, Zap, Heart, MessageCircle, RefreshCw, Clock, Users } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard, { JCardHeader, JCardTitle, JCardDescription, JCardContent } from "@/components/ui/JCard";
import GlassBanner from "@/components/ui/GlassBanner";
import { toast } from "sonner";

export default function AdminBots() {
  const [lastRun, setLastRun] = useState(null);

  // Estatísticas
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['bot-stats'],
    queryFn: async () => {
      const posts = await base44.entities.ActivityFeed.list('-created_date', 100);
      const botPosts = posts.filter(p => p.user_id?.includes('.bot') || p.user_id?.includes('@jestfly.bot'));
      const totalLikes = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
      const totalComments = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);
      
      return {
        totalPosts: posts.length,
        botPosts: botPosts.length,
        totalLikes,
        totalComments,
        recentActivity: posts.slice(0, 5)
      };
    }
  });

  // Executar bots
  const runBots = useMutation({
    mutationFn: async (action) => {
      const response = await base44.functions.invoke('communityBots', { action });
      return response.data;
    },
    onSuccess: (data) => {
      setLastRun(new Date().toLocaleTimeString());
      refetchStats();
      toast.success('Bots executados com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao executar bots: ' + error.message);
    }
  });

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <GlassBanner
          icon={Bot}
          title="Community Bots"
          subtitle="Gerenciamento de interações automatizadas"
          gradient="from-cyan-500/20 via-blue-500/10 to-transparent"
          iconColor="text-cyan-400"
          iconBg="bg-cyan-500/20"
          className="mb-6"
        />

        {/* Status */}
        {lastRun && (
          <div className="mb-6 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-400" />
            <span className="text-sm text-emerald-400">Última execução: {lastRun}</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <JCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <MessageCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-textPrimary">{stats?.totalPosts || 0}</p>
                <p className="text-xs text-textSecondary">Total Posts</p>
              </div>
            </div>
          </JCard>

          <JCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                <Bot className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-textPrimary">{stats?.botPosts || 0}</p>
                <p className="text-xs text-textSecondary">Posts de Bots</p>
              </div>
            </div>
          </JCard>

          <JCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                <Heart className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-textPrimary">{stats?.totalLikes || 0}</p>
                <p className="text-xs text-textSecondary">Total Likes</p>
              </div>
            </div>
          </JCard>

          <JCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Users className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-textPrimary">{stats?.totalComments || 0}</p>
                <p className="text-xs text-textSecondary">Comentários</p>
              </div>
            </div>
          </JCard>
        </div>

        {/* Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-400" />
                Ações Manuais
              </JCardTitle>
              <JCardDescription>
                Execute ações específicas dos bots
              </JCardDescription>
            </JCardHeader>
            <JCardContent className="space-y-3">
              <JButton 
                className="w-full justify-start"
                variant="outline"
                onClick={() => runBots.mutate('generate_posts')}
                disabled={runBots.isPending}
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Gerar Posts (1-3)
              </JButton>
              
              <JButton 
                className="w-full justify-start"
                variant="outline"
                onClick={() => runBots.mutate('generate_likes')}
                disabled={runBots.isPending}
              >
                <Heart className="h-4 w-4 mr-2" />
                Adicionar Likes
              </JButton>
              
              <JButton 
                className="w-full justify-start"
                variant="outline"
                onClick={() => runBots.mutate('generate_comments')}
                disabled={runBots.isPending}
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Gerar Comentários
              </JButton>

              <hr className="border-borderSubtle" />

              <JButton 
                className="w-full"
                glow
                onClick={() => runBots.mutate('run_all')}
                disabled={runBots.isPending}
              >
                {runBots.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                Executar Tudo
              </JButton>
            </JCardContent>
          </JCard>

          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-400" />
                Automação
              </JCardTitle>
              <JCardDescription>
                Configure execução automática
              </JCardDescription>
            </JCardHeader>
            <JCardContent>
              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <h4 className="font-medium text-textPrimary mb-2">Como automatizar:</h4>
                <ol className="text-sm text-textSecondary space-y-2">
                  <li>1. Use um serviço de cron jobs externo (ex: cron-job.org)</li>
                  <li>2. Configure para chamar a função <code className="px-1 py-0.5 bg-surface rounded">communityBots</code></li>
                  <li>3. Envie <code className="px-1 py-0.5 bg-surface rounded">{`{"action": "run_all"}`}</code></li>
                  <li>4. Defina o intervalo (recomendado: a cada 30-60 min)</li>
                </ol>
              </div>

              <div className="mt-4 p-3 rounded-lg bg-surface/50">
                <p className="text-xs text-textSecondary">
                  💡 Dica: Para parecer mais natural, varie os horários e a quantidade de interações.
                </p>
              </div>
            </JCardContent>
          </JCard>
        </div>

        {/* Recent Activity */}
        <JCard className="mt-6">
          <JCardHeader>
            <JCardTitle>Atividade Recente</JCardTitle>
          </JCardHeader>
          <JCardContent>
            <div className="space-y-3">
              {stats?.recentActivity?.slice(0, 5).map(activity => (
                <div key={activity.id} className="flex items-center gap-3 p-3 rounded-lg bg-surface/50">
                  <img 
                    src={activity.user_avatar} 
                    alt="" 
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-textPrimary font-medium">{activity.user_name}</p>
                    <p className="text-xs text-textSecondary truncate">{activity.content}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-textSecondary">
                    <span className="flex items-center gap-1">
                      <Heart className="h-3 w-3" /> {activity.likes_count || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="h-3 w-3" /> {activity.comments_count || 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </JCardContent>
        </JCard>
      </div>
    </div>
  );
}