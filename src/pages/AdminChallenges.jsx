import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Target, Plus, Edit2, Trash2, Eye, EyeOff, Star, Clock,
  Users, Zap, Coins, Award, Calendar, Filter, Search,
  ChevronDown, MoreVertical, Copy, Play, Pause
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const CHALLENGE_TYPES = [
  { value: 'daily', label: 'Diário', color: 'text-blue-400' },
  { value: 'weekly', label: 'Semanal', color: 'text-green-400' },
  { value: 'monthly', label: 'Mensal', color: 'text-purple-400' },
  { value: 'seasonal', label: 'Sazonal', color: 'text-amber-400' },
  { value: 'permanent', label: 'Permanente', color: 'text-gray-400' },
  { value: 'special', label: 'Especial', color: 'text-pink-400' },
];

const CATEGORIES = [
  { value: 'social', label: 'Social' },
  { value: 'purchase', label: 'Compras' },
  { value: 'nft', label: 'NFT' },
  { value: 'community', label: 'Comunidade' },
  { value: 'referral', label: 'Indicação' },
  { value: 'engagement', label: 'Engajamento' },
  { value: 'creator', label: 'Criador' },
  { value: 'exploration', label: 'Exploração' },
];

const ACTIONS = [
  { value: 'purchase', label: 'Fazer compra' },
  { value: 'post', label: 'Criar post' },
  { value: 'like', label: 'Curtir conteúdo' },
  { value: 'comment', label: 'Comentar' },
  { value: 'follow', label: 'Seguir usuário' },
  { value: 'share', label: 'Compartilhar' },
  { value: 'refer', label: 'Indicar amigo' },
  { value: 'login', label: 'Login diário' },
  { value: 'mint_nft', label: 'Mintar NFT' },
  { value: 'stake_nft', label: 'Stake de NFT' },
  { value: 'collect', label: 'Colecionar item' },
  { value: 'complete_profile', label: 'Completar perfil' },
  { value: 'attend_event', label: 'Participar de evento' },
  { value: 'custom', label: 'Customizado' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Fácil', color: 'text-green-400' },
  { value: 'medium', label: 'Médio', color: 'text-amber-400' },
  { value: 'hard', label: 'Difícil', color: 'text-orange-400' },
  { value: 'extreme', label: 'Extremo', color: 'text-red-400' },
];

const DEFAULT_CHALLENGE = {
  title: '',
  description: '',
  short_description: '',
  type: 'weekly',
  category: 'engagement',
  difficulty: 'medium',
  requirements: {
    action: 'purchase',
    target_count: 1,
  },
  rewards: {
    xp: 50,
    jestcoin: 0,
    seal_points: 0,
  },
  is_active: true,
  is_featured: false,
  is_hidden: false,
};

export default function AdminChallenges() {
  const [activeTab, setActiveTab] = useState('challenges');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_CHALLENGE);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  const queryClient = useQueryClient();

  // Fetch challenges
  const { data: challenges = [], isLoading: loadingChallenges } = useQuery({
    queryKey: ['admin-challenges'],
    queryFn: () => base44.entities.Challenge.list('-created_date'),
  });

  // Fetch daily missions
  const { data: missions = [], isLoading: loadingMissions } = useQuery({
    queryKey: ['admin-missions'],
    queryFn: () => base44.entities.DailyMission.list(),
  });

  // Fetch achievements
  const { data: achievements = [], isLoading: loadingAchievements } = useQuery({
    queryKey: ['admin-achievements'],
    queryFn: () => base44.entities.Achievement.list(),
  });

  // Mutations
  const createChallenge = useMutation({
    mutationFn: (data) => base44.entities.Challenge.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      setShowModal(false);
      setFormData(DEFAULT_CHALLENGE);
      toast.success('Desafio criado!');
    },
  });

  const updateChallenge = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Challenge.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      setShowModal(false);
      setEditingItem(null);
      toast.success('Desafio atualizado!');
    },
  });

  const deleteChallenge = useMutation({
    mutationFn: (id) => base44.entities.Challenge.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
      toast.success('Desafio excluído');
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }) => base44.entities.Challenge.update(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-challenges']);
    },
  });

  // Handlers
  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleCreate = () => {
    setEditingItem(null);
    setFormData(DEFAULT_CHALLENGE);
    setShowModal(true);
  };

  const handleSubmit = () => {
    if (editingItem) {
      updateChallenge.mutate({ id: editingItem.id, data: formData });
    } else {
      createChallenge.mutate(formData);
    }
  };

  const handleDuplicate = (item) => {
    setEditingItem(null);
    setFormData({ ...item, title: `${item.title} (cópia)`, id: undefined });
    setShowModal(true);
  };

  // Filter
  const filteredChallenges = challenges.filter(c => {
    if (filterType !== 'all' && c.type !== filterType) return false;
    if (searchQuery && !c.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Stats
  const stats = {
    total: challenges.length,
    active: challenges.filter(c => c.is_active).length,
    featured: challenges.filter(c => c.is_featured).length,
    totalCompletions: challenges.reduce((sum, c) => sum + (c.current_completions || 0), 0),
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Target}
          title="Gamificação"
          subtitle="Gerencie desafios, missões diárias e conquistas"
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
          action={
            <JButton glow onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Desafio
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Target className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
                <p className="text-xs text-gray-500">Total Desafios</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <Play className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.active}</p>
                <p className="text-xs text-gray-500">Ativos</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Star className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.featured}</p>
                <p className="text-xs text-gray-500">Em Destaque</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Users className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalCompletions}</p>
                <p className="text-xs text-gray-500">Completados</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 p-1">
            <TabsTrigger value="challenges" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Target className="h-4 w-4 mr-2" />
              Desafios ({challenges.length})
            </TabsTrigger>
            <TabsTrigger value="missions" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Calendar className="h-4 w-4 mr-2" />
              Missões Diárias ({missions.length})
            </TabsTrigger>
            <TabsTrigger value="achievements" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Award className="h-4 w-4 mr-2" />
              Conquistas ({achievements.length})
            </TabsTrigger>
          </TabsList>

          {/* Challenges Tab */}
          <TabsContent value="challenges" className="space-y-4 mt-4">
            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar desafio..."
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40 bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {CHALLENGE_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Challenges List */}
            <div className="space-y-3">
              {loadingChallenges ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
                </div>
              ) : (
                filteredChallenges.map(challenge => {
                  const typeConfig = CHALLENGE_TYPES.find(t => t.value === challenge.type);
                  const diffConfig = DIFFICULTIES.find(d => d.value === challenge.difficulty);
                  
                  return (
                    <GlassCard key={challenge.id} padding="md" hover>
                      <div className="flex items-center gap-4">
                        {/* Icon */}
                        <div className={cn(
                          "p-3 rounded-xl shrink-0",
                          challenge.is_active ? "bg-purple-500/20" : "bg-gray-800"
                        )}>
                          <Target className={cn(
                            "h-6 w-6",
                            challenge.is_active ? "text-purple-400" : "text-gray-600"
                          )} />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-white">{challenge.title}</h4>
                            {challenge.is_featured && (
                              <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                            )}
                            {challenge.is_hidden && (
                              <EyeOff className="h-4 w-4 text-gray-500" />
                            )}
                          </div>
                          <p className="text-sm text-gray-500 truncate">{challenge.short_description || challenge.description}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <JBadge variant="secondary" size="sm" className={typeConfig?.color}>
                              {typeConfig?.label}
                            </JBadge>
                            <JBadge variant="secondary" size="sm" className={diffConfig?.color}>
                              {diffConfig?.label}
                            </JBadge>
                            <JBadge variant="info" size="sm">
                              +{challenge.rewards?.xp || 0} XP
                            </JBadge>
                            {challenge.rewards?.jestcoin > 0 && (
                              <JBadge variant="success" size="sm">
                                +{challenge.rewards.jestcoin} JC
                              </JBadge>
                            )}
                          </div>
                        </div>

                        {/* Stats */}
                        <div className="text-right shrink-0 hidden md:block">
                          <p className="text-lg font-bold text-white">{challenge.current_completions || 0}</p>
                          <p className="text-xs text-gray-500">completados</p>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          <Switch
                            checked={challenge.is_active}
                            onCheckedChange={(checked) => toggleActive.mutate({ id: challenge.id, is_active: checked })}
                          />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <JButton variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </JButton>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(challenge)}>
                                <Edit2 className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDuplicate(challenge)}>
                                <Copy className="h-4 w-4 mr-2" />
                                Duplicar
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => deleteChallenge.mutate(challenge.id)}
                                className="text-red-400"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </GlassCard>
                  );
                })
              )}

              {!loadingChallenges && filteredChallenges.length === 0 && (
                <GlassCard className="text-center py-12">
                  <Target className="h-12 w-12 text-gray-700 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhum desafio encontrado</p>
                  <JButton variant="ghost" className="mt-4" onClick={handleCreate}>
                    <Plus className="h-4 w-4 mr-2" />
                    Criar primeiro desafio
                  </JButton>
                </GlassCard>
              )}
            </div>
          </TabsContent>

          {/* Missions Tab */}
          <TabsContent value="missions" className="mt-4">
            <GlassCard>
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-400">Gerenciamento de missões diárias em breve</p>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="mt-4">
            <GlassCard>
              <div className="text-center py-8">
                <Award className="h-12 w-12 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-400">Gerenciamento de conquistas em breve</p>
              </div>
            </GlassCard>
          </TabsContent>
        </Tabs>

        {/* Create/Edit Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-[#0a0a12] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingItem ? 'Editar Desafio' : 'Novo Desafio'}
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Título</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Nome do desafio"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Descrição Curta</Label>
                  <Input
                    value={formData.short_description}
                    onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                    placeholder="Breve descrição para cards"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Descrição Completa</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Descrição detalhada..."
                    className="bg-white/5 border-white/10"
                    rows={3}
                  />
                </div>
              </div>

              {/* Type & Category */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Tipo</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(v) => setFormData({ ...formData, type: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHALLENGE_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Categoria</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(v) => setFormData({ ...formData, category: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Dificuldade</Label>
                  <Select 
                    value={formData.difficulty} 
                    onValueChange={(v) => setFormData({ ...formData, difficulty: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DIFFICULTIES.map(d => (
                        <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Requirements */}
              <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                <Label className="text-sm font-semibold mb-3 block">Requisitos</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Ação</Label>
                    <Select 
                      value={formData.requirements?.action} 
                      onValueChange={(v) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, action: v } 
                      })}
                    >
                      <SelectTrigger className="bg-white/5 border-white/10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACTIONS.map(a => (
                          <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Quantidade</Label>
                    <Input
                      type="number"
                      value={formData.requirements?.target_count || 1}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, target_count: parseInt(e.target.value) } 
                      })}
                      className="bg-white/5 border-white/10"
                      min={1}
                    />
                  </div>
                </div>
              </div>

              {/* Rewards */}
              <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                <Label className="text-sm font-semibold mb-3 block">Recompensas</Label>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs">XP</Label>
                    <Input
                      type="number"
                      value={formData.rewards?.xp || 0}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        rewards: { ...formData.rewards, xp: parseInt(e.target.value) } 
                      })}
                      className="bg-white/5 border-white/10"
                      min={0}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">JestCoin</Label>
                    <Input
                      type="number"
                      value={formData.rewards?.jestcoin || 0}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        rewards: { ...formData.rewards, jestcoin: parseInt(e.target.value) } 
                      })}
                      className="bg-white/5 border-white/10"
                      min={0}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Pontos Selo</Label>
                    <Input
                      type="number"
                      value={formData.rewards?.seal_points || 0}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        rewards: { ...formData.rewards, seal_points: parseInt(e.target.value) } 
                      })}
                      className="bg-white/5 border-white/10"
                      min={0}
                    />
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                  />
                  <Label>Ativo</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                  />
                  <Label>Destaque</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_hidden}
                    onCheckedChange={(v) => setFormData({ ...formData, is_hidden: v })}
                  />
                  <Label>Secreto</Label>
                </div>
              </div>
            </div>

            <DialogFooter>
              <JButton variant="ghost" onClick={() => setShowModal(false)}>
                Cancelar
              </JButton>
              <JButton 
                glow 
                onClick={handleSubmit}
                disabled={!formData.title || createChallenge.isPending || updateChallenge.isPending}
              >
                {editingItem ? 'Salvar' : 'Criar'}
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}