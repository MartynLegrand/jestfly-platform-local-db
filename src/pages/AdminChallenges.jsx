import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Target, Plus, Trash2, Edit2, Loader2, Trophy, Gift,
  Calendar, Users, Zap
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import BadgeCard from "@/components/gamification/BadgeCard";
import { toast } from "sonner";
import moment from 'moment';

export default function AdminChallenges() {
  const [activeTab, setActiveTab] = useState('challenges');
  const [showChallengeDialog, setShowChallengeDialog] = useState(false);
  const [showBadgeDialog, setShowBadgeDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const queryClient = useQueryClient();

  // Fetch data
  const { data: challenges = [], isLoading: loadingChallenges } = useQuery({
    queryKey: ['admin-challenges'],
    queryFn: () => base44.entities.Challenge.list('-created_date', 100),
  });

  const { data: badges = [], isLoading: loadingBadges } = useQuery({
    queryKey: ['admin-badges'],
    queryFn: () => base44.entities.Badge.list('-created_date', 100),
  });

  // Mutations
  const createChallengeMutation = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.Challenge.create(data);
      await AuditService.logEntityCreate('Challenge', result.id, data);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      toast.success('Desafio criado!');
      setShowChallengeDialog(false);
    }
  });

  const updateChallengeMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      await base44.entities.Challenge.update(id, data);
      await AuditService.logEntityUpdate('Challenge', id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      toast.success('Desafio atualizado!');
      setShowChallengeDialog(false);
      setEditingItem(null);
    }
  });

  const deleteChallengeMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.Challenge.delete(id);
      await AuditService.logEntityDelete('Challenge', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      toast.success('Desafio excluído!');
    }
  });

  const createBadgeMutation = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.Badge.create(data);
      await AuditService.logEntityCreate('Badge', result.id, data);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-badges']);
      toast.success('Emblema criado!');
      setShowBadgeDialog(false);
    }
  });

  const deleteBadgeMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.Badge.delete(id);
      await AuditService.logEntityDelete('Badge', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-badges']);
      toast.success('Emblema excluído!');
    }
  });

  const isLoading = loadingChallenges || loadingBadges;

  if (isLoading) {
    return (
      <PageShell title="Gamificação">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Gamificação"
      subtitle="Gerencie desafios e emblemas"
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="challenges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Target className="h-4 w-4 mr-2" />
            Desafios
          </TabsTrigger>
          <TabsTrigger value="badges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Trophy className="h-4 w-4 mr-2" />
            Emblemas
          </TabsTrigger>
        </TabsList>

        {/* Challenges Tab */}
        <TabsContent value="challenges">
          <SectionBlock
            title="Desafios"
            description="Crie desafios para engajar usuários"
            actions={
              <Dialog open={showChallengeDialog} onOpenChange={setShowChallengeDialog}>
                <DialogTrigger asChild>
                  <JButton onClick={() => setEditingItem(null)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo Desafio
                  </JButton>
                </DialogTrigger>
                <DialogContent className="bg-background border-borderSubtle max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-textPrimary">
                      {editingItem ? 'Editar Desafio' : 'Novo Desafio'}
                    </DialogTitle>
                  </DialogHeader>
                  <ChallengeForm
                    initialData={editingItem}
                    badges={badges}
                    onSubmit={(data) => {
                      if (editingItem) {
                        updateChallengeMutation.mutate({ id: editingItem.id, data });
                      } else {
                        createChallengeMutation.mutate(data);
                      }
                    }}
                    isLoading={createChallengeMutation.isPending || updateChallengeMutation.isPending}
                  />
                </DialogContent>
              </Dialog>
            }
          >
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {challenges.map((challenge, idx) => (
                <SlideUp key={challenge.id} delay={idx * 0.03}>
                  <JCard className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <JBadge variant={challenge.status === 'active' ? 'success' : challenge.status === 'ended' ? 'outline' : 'warning'}>
                          {challenge.status}
                        </JBadge>
                        <JBadge variant="outline">{challenge.type}</JBadge>
                      </div>
                      <div className="flex gap-1">
                        <JButton 
                          variant="ghost" 
                          size="sm"
                          onClick={() => { setEditingItem(challenge); setShowChallengeDialog(true); }}
                        >
                          <Edit2 className="h-3 w-3" />
                        </JButton>
                        <JButton 
                          variant="ghost" 
                          size="sm"
                          className="text-red-400"
                          onClick={() => deleteChallengeMutation.mutate(challenge.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </JButton>
                      </div>
                    </div>
                    
                    <h3 className="font-semibold text-textPrimary mb-1">{challenge.title}</h3>
                    <p className="text-sm text-textSecondary mb-3 line-clamp-2">{challenge.description}</p>
                    
                    <div className="flex items-center justify-between text-xs text-textSecondary">
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Meta: {challenge.goal_value}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {challenge.participants_count || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Gift className="h-3 w-3" />
                        {challenge.reward_value} {challenge.reward_type === 'jestcoin' ? 'JC' : ''}
                      </span>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
        </TabsContent>

        {/* Badges Tab */}
        <TabsContent value="badges">
          <SectionBlock
            title="Emblemas"
            description="Crie emblemas para recompensar usuários"
            actions={
              <Dialog open={showBadgeDialog} onOpenChange={setShowBadgeDialog}>
                <DialogTrigger asChild>
                  <JButton>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo Emblema
                  </JButton>
                </DialogTrigger>
                <DialogContent className="bg-background border-borderSubtle max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-textPrimary">Novo Emblema</DialogTitle>
                  </DialogHeader>
                  <BadgeForm
                    onSubmit={(data) => createBadgeMutation.mutate(data)}
                    isLoading={createBadgeMutation.isPending}
                  />
                </DialogContent>
              </Dialog>
            }
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {badges.map((badge, idx) => (
                <SlideUp key={badge.id} delay={idx * 0.03}>
                  <div className="relative group">
                    <BadgeCard badge={badge} earned />
                    <button
                      onClick={() => deleteBadgeMutation.mutate(badge.id)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}

// Challenge Form Component
function ChallengeForm({ initialData, badges, onSubmit, isLoading }) {
  const [formData, setFormData] = useState(initialData || {
    title: '',
    description: '',
    type: 'weekly',
    category: 'engagement',
    goal_type: 'flow_runs',
    goal_value: 10,
    reward_type: 'jestcoin',
    reward_value: 100,
    status: 'upcoming',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-textSecondary mb-1 block">Título</label>
        <Input
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="bg-surface border-borderSubtle"
          required
        />
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-1 block">Descrição</label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="bg-surface border-borderSubtle"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-textSecondary mb-1 block">Tipo</label>
          <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Semanal</SelectItem>
              <SelectItem value="monthly">Mensal</SelectItem>
              <SelectItem value="special">Especial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm text-textSecondary mb-1 block">Categoria</label>
          <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="planner">Planner</SelectItem>
              <SelectItem value="nft">NFT</SelectItem>
              <SelectItem value="store">Loja</SelectItem>
              <SelectItem value="community">Comunidade</SelectItem>
              <SelectItem value="engagement">Engajamento</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-textSecondary mb-1 block">Tipo de Meta</label>
          <Select value={formData.goal_type} onValueChange={(v) => setFormData({ ...formData, goal_type: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flow_runs">Execuções de Fluxo</SelectItem>
              <SelectItem value="flow_create">Fluxos Criados</SelectItem>
              <SelectItem value="nft_create">NFTs Criados</SelectItem>
              <SelectItem value="post_create">Posts Criados</SelectItem>
              <SelectItem value="jestcoin_earn">JestCoin Ganhos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm text-textSecondary mb-1 block">Valor da Meta</label>
          <Input
            type="number"
            value={formData.goal_value}
            onChange={(e) => setFormData({ ...formData, goal_value: Number(e.target.value) })}
            className="bg-surface border-borderSubtle"
            min={1}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-textSecondary mb-1 block">Tipo de Recompensa</label>
          <Select value={formData.reward_type} onValueChange={(v) => setFormData({ ...formData, reward_type: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="jestcoin">JestCoin</SelectItem>
              <SelectItem value="badge">Emblema</SelectItem>
              <SelectItem value="nft">NFT</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm text-textSecondary mb-1 block">Valor da Recompensa</label>
          <Input
            type="number"
            value={formData.reward_value}
            onChange={(e) => setFormData({ ...formData, reward_value: Number(e.target.value) })}
            className="bg-surface border-borderSubtle"
          />
        </div>
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-1 block">Status</label>
        <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
          <SelectTrigger className="bg-surface border-borderSubtle">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="upcoming">Em Breve</SelectItem>
            <SelectItem value="active">Ativo</SelectItem>
            <SelectItem value="ended">Encerrado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <JButton type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Target className="h-4 w-4 mr-2" />}
        {initialData ? 'Atualizar' : 'Criar'} Desafio
      </JButton>
    </form>
  );
}

// Badge Form Component
function BadgeForm({ onSubmit, isLoading }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: '🏆',
    category: 'engagement',
    rarity: 'common',
    requirement_type: 'manual',
    requirement_value: 1,
    jestcoin_reward: 50,
    is_active: true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const emojis = ['🏆', '⭐', '🔥', '💎', '🎯', '⚡', '🚀', '💪', '🎨', '🎵', '🛍️', '💬', '🌟', '👑', '🏅'];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-textSecondary mb-1 block">Nome</label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="bg-surface border-borderSubtle"
          required
        />
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-1 block">Descrição</label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="bg-surface border-borderSubtle"
          rows={2}
        />
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-2 block">Ícone</label>
        <div className="flex flex-wrap gap-2">
          {emojis.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => setFormData({ ...formData, icon: emoji })}
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all ${
                formData.icon === emoji ? 'bg-primary/20 ring-2 ring-primary' : 'bg-surface hover:bg-surfaceAlt'
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-textSecondary mb-1 block">Categoria</label>
          <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="planner">Planner</SelectItem>
              <SelectItem value="nft">NFT</SelectItem>
              <SelectItem value="store">Loja</SelectItem>
              <SelectItem value="community">Comunidade</SelectItem>
              <SelectItem value="engagement">Engajamento</SelectItem>
              <SelectItem value="special">Especial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm text-textSecondary mb-1 block">Raridade</label>
          <Select value={formData.rarity} onValueChange={(v) => setFormData({ ...formData, rarity: v })}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="common">Comum</SelectItem>
              <SelectItem value="uncommon">Incomum</SelectItem>
              <SelectItem value="rare">Raro</SelectItem>
              <SelectItem value="epic">Épico</SelectItem>
              <SelectItem value="legendary">Lendário</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-1 block">Recompensa em JestCoin</label>
        <Input
          type="number"
          value={formData.jestcoin_reward}
          onChange={(e) => setFormData({ ...formData, jestcoin_reward: Number(e.target.value) })}
          className="bg-surface border-borderSubtle"
        />
      </div>

      <JButton type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trophy className="h-4 w-4 mr-2" />}
        Criar Emblema
      </JButton>
    </form>
  );
}