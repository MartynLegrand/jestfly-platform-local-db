import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Crown, Plus, Edit2, Users, TrendingUp, Coins, Calendar, Settings
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fanClubService } from "@/components/services/FanClubService";

const defaultTiers = [
  { name: 'Bronze', price: 50, duration_days: 30, benefits: ['Acesso ao chat exclusivo', 'Badge Bronze'] },
  { name: 'Silver', price: 100, duration_days: 30, benefits: ['Chat exclusivo', 'Badge Silver', 'Conteúdo behind-the-scenes'] },
  { name: 'Gold', price: 200, duration_days: 30, benefits: ['Todos os benefícios Silver', 'NFT exclusivo mensal', 'Desconto de 10% na loja'] },
];

export default function ArtistFanClub() {
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [clubName, setClubName] = useState('');
  const [clubDescription, setClubDescription] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: fanClub } = useQuery({
    queryKey: ['artist-fanclub', user?.email],
    queryFn: () => fanClubService.getArtistFanClub(user.email),
    enabled: !!user?.email,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['fanclub-members', fanClub?.id],
    queryFn: () => fanClubService.getFanClubMembers(fanClub.id),
    enabled: !!fanClub?.id,
  });

  const { data: stats } = useQuery({
    queryKey: ['fanclub-stats', fanClub?.id],
    queryFn: () => fanClubService.getFanClubStats(fanClub.id),
    enabled: !!fanClub?.id,
  });

  const createClubMutation = useMutation({
    mutationFn: () => fanClubService.createFanClub(user.email, {
      name: clubName,
      description: clubDescription,
      tiers: defaultTiers,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-fanclub']);
      setShowCreateModal(false);
      setClubName('');
      setClubDescription('');
      toast.success('Fan Club criado!');
    },
  });

  const activeMembers = members.filter(m => m.status === 'active');
  const expiredMembers = members.filter(m => m.status === 'expired');

  if (!fanClub) {
    return (
      <PageShell title="Fan Club" subtitle="Crie seu clube de fãs exclusivo">
        <div className="max-w-2xl mx-auto">
          <GlassCard className="text-center py-12">
            <div className="w-20 h-20 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
              <Crown className="w-10 h-10 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-textPrimary mb-2">Crie Seu Fan Club</h3>
            <p className="text-textSecondary mb-6">
              Ofereça memberships exclusivas e conteúdo especial para seus fãs mais dedicados.
            </p>

            <div className="space-y-4 max-w-md mx-auto mb-6">
              <div>
                <Label>Nome do Fan Club</Label>
                <Input
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Ex: Membros VIP"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={clubDescription}
                  onChange={(e) => setClubDescription(e.target.value)}
                  placeholder="Descrição dos benefícios..."
                  rows={3}
                  className="mt-1"
                />
              </div>
            </div>

            <JButton
              onClick={() => createClubMutation.mutate()}
              glow
              disabled={!clubName || createClubMutation.isPending}
            >
              {createClubMutation.isPending ? 'Criando...' : 'Criar Fan Club'}
            </JButton>
          </GlassCard>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Meu Fan Club"
      subtitle={fanClub.name}
      actions={
        <JButton variant="secondary">
          <Settings className="w-4 h-4 mr-2" />
          Configurações
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Crown}
          title={fanClub.name}
          subtitle={`${activeMembers.length} membros ativos`}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <GlassCard className="text-center">
              <Users className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.totalMembers}</p>
              <p className="text-xs text-textSecondary">Membros Ativos</p>
            </GlassCard>
            <GlassCard className="text-center">
              <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.totalRevenue || 0}</p>
              <p className="text-xs text-textSecondary">Receita Total (JC)</p>
            </GlassCard>
            <GlassCard className="text-center">
              <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{Math.round(stats.avgMembershipValue || 0)}</p>
              <p className="text-xs text-textSecondary">Valor Médio</p>
            </GlassCard>
            <GlassCard className="text-center">
              <Calendar className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.expiredMembers}</p>
              <p className="text-xs text-textSecondary">Expirados</p>
            </GlassCard>
          </div>
        )}

        <Tabs defaultValue="active">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="active">
              Ativos ({activeMembers.length})
            </TabsTrigger>
            <TabsTrigger value="expired">
              Expirados ({expiredMembers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-4 space-y-2">
            {activeMembers.map(member => (
              <MemberCard key={member.id} member={member} />
            ))}
          </TabsContent>

          <TabsContent value="expired" className="mt-4 space-y-2 opacity-60">
            {expiredMembers.map(member => (
              <MemberCard key={member.id} member={member} />
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function MemberCard({ member }) {
  const isExpiringSoon = new Date(member.expires_at) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return (
    <GlassCard hover>
      <div className="flex items-center gap-4">
        <JAvatar src={member.user_avatar} fallback={member.user_name} size="md" />

        <div className="flex-1 min-w-0">
          <p className="font-medium text-textPrimary">{member.user_name}</p>
          <div className="flex items-center gap-2 mt-1">
            <JBadge variant="info" size="sm">{member.tier}</JBadge>
            {member.auto_renew && (
              <JBadge variant="success" size="sm">Auto-renew</JBadge>
            )}
          </div>
        </div>

        <div className="text-right">
          <p className="text-sm text-textSecondary">Expira em</p>
          <p className={cn(
            "text-sm font-medium",
            isExpiringSoon ? "text-amber-400" : "text-textPrimary"
          )}>
            {moment(member.expires_at).fromNow()}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}