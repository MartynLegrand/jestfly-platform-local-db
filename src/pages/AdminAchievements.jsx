import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Trophy, Plus, Pencil, Trash2, Search, Filter,
  Zap, Coins, Users, Sparkles, Target, Star
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const rarityOptions = [
  { value: 'common', label: 'Comum', color: 'text-gray-400' },
  { value: 'uncommon', label: 'Incomum', color: 'text-green-400' },
  { value: 'rare', label: 'Raro', color: 'text-blue-400' },
  { value: 'epic', label: 'Épico', color: 'text-purple-400' },
  { value: 'legendary', label: 'Lendário', color: 'text-amber-400' },
];

const categoryOptions = [
  { value: 'engagement', label: 'Engajamento', icon: Target },
  { value: 'nft', label: 'NFTs', icon: Sparkles },
  { value: 'community', label: 'Comunidade', icon: Users },
  { value: 'economy', label: 'Economia', icon: Coins },
  { value: 'special', label: 'Especial', icon: Star },
  { value: 'planner', label: 'Planner', icon: Zap },
];

const requirementTypes = [
  { value: 'manual', label: 'Manual' },
  { value: 'level', label: 'Nível' },
  { value: 'xp_total', label: 'XP Total' },
  { value: 'nfts_owned', label: 'NFTs Possuídos' },
  { value: 'posts_count', label: 'Posts Criados' },
  { value: 'followers_count', label: 'Seguidores' },
  { value: 'referrals_count', label: 'Indicações' },
  { value: 'transactions_count', label: 'Transações' },
  { value: 'streak_days', label: 'Dias de Streak' },
  { value: 'bookings_completed', label: 'Bookings Concluídos' },
  { value: 'challenges_completed', label: 'Desafios Completos' },
  { value: 'nft_rarity', label: 'NFT por Raridade' },
  { value: 'flow_count', label: 'Flows Criados' },
];

const emptyAchievement = {
  name: '',
  description: '',
  icon: '🏆',
  category: 'engagement',
  rarity: 'common',
  requirement_type: 'manual',
  requirement_value: 1,
  xp_reward: 0,
  jestcoin_reward: 0,
  is_active: true,
  is_secret: false,
};

export default function AdminAchievements() {
  const [showModal, setShowModal] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState(null);
  const [formData, setFormData] = useState(emptyAchievement);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const queryClient = useQueryClient();

  // Buscar achievements
  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['admin-achievements'],
    queryFn: () => base44.entities.Achievement.list('order'),
  });

  // Estatísticas
  const { data: stats } = useQuery({
    queryKey: ['achievement-stats'],
    queryFn: async () => {
      const userAchievements = await base44.entities.UserAchievement.list();
      return {
        total: achievements.length,
        unlocked: userAchievements.length,
        byCategory: achievements.reduce((acc, a) => {
          acc[a.category] = (acc[a.category] || 0) + 1;
          return acc;
        }, {})
      };
    },
    enabled: achievements.length > 0,
  });

  // Criar achievement
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Achievement.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      toast.success('Conquista criada!');
      handleCloseModal();
    },
    onError: (err) => toast.error(err.message),
  });

  // Atualizar achievement
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Achievement.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      toast.success('Conquista atualizada!');
      handleCloseModal();
    },
    onError: (err) => toast.error(err.message),
  });

  // Deletar achievement
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Achievement.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      toast.success('Conquista deletada!');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleOpenModal = (achievement = null) => {
    if (achievement) {
      setEditingAchievement(achievement);
      setFormData(achievement);
    } else {
      setEditingAchievement(null);
      setFormData(emptyAchievement);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAchievement(null);
    setFormData(emptyAchievement);
  };

  const handleSubmit = () => {
    if (!formData.name) {
      toast.error('Nome é obrigatório');
      return;
    }

    if (editingAchievement) {
      updateMutation.mutate({ id: editingAchievement.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id) => {
    if (confirm('Deletar esta conquista?')) {
      deleteMutation.mutate(id);
    }
  };

  // Filtrar achievements
  const filteredAchievements = achievements.filter(a => {
    const matchesSearch = a.name?.toLowerCase().includes(search.toLowerCase()) ||
                          a.description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || a.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <PageShell
      title="Gerenciar Conquistas"
      subtitle="Crie e gerencie conquistas para a plataforma"
      actions={
        <JButton onClick={() => handleOpenModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Conquista
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Trophy}
          title="Sistema de Conquistas"
          subtitle={`${achievements.length} conquistas configuradas`}
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {categoryOptions.map(cat => {
            const count = stats?.byCategory?.[cat.value] || 0;
            const Icon = cat.icon;
            return (
              <GlassCard key={cat.value} className="text-center p-4">
                <Icon className="w-6 h-6 mx-auto mb-2 text-primary" />
                <p className="text-lg font-bold text-textPrimary">{count}</p>
                <p className="text-xs text-textSecondary">{cat.label}</p>
              </GlassCard>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
              <Input
                placeholder="Buscar conquistas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categoryOptions.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Achievements Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredAchievements.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhuma conquista encontrada
            </h3>
            <JButton onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Criar primeira conquista
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredAchievements.map((achievement, idx) => {
                const rarity = rarityOptions.find(r => r.value === achievement.rarity);
                const category = categoryOptions.find(c => c.value === achievement.category);
                const CategoryIcon = category?.icon || Trophy;

                return (
                  <motion.div
                    key={achievement.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <GlassCard className="relative group">
                      {/* Actions */}
                      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleOpenModal(achievement)}
                          className="p-1.5 rounded-lg bg-surface hover:bg-primary/20 transition-colors"
                        >
                          <Pencil className="w-4 h-4 text-textSecondary" />
                        </button>
                        <button
                          onClick={() => handleDelete(achievement.id)}
                          className="p-1.5 rounded-lg bg-surface hover:bg-red-500/20 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      </div>

                      {/* Content */}
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-xl bg-surface flex items-center justify-center text-3xl shrink-0">
                          {achievement.icon || '🏆'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-textPrimary truncate">
                              {achievement.name}
                            </h4>
                            {!achievement.is_active && (
                              <JBadge variant="secondary" size="sm">Inativo</JBadge>
                            )}
                          </div>
                          <p className="text-sm text-textSecondary line-clamp-2 mb-3">
                            {achievement.description}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <JBadge variant="outline" size="sm" className={rarity?.color}>
                              {rarity?.label}
                            </JBadge>
                            <JBadge variant="secondary" size="sm" className="gap-1">
                              <CategoryIcon className="w-3 h-3" />
                              {category?.label}
                            </JBadge>
                          </div>
                        </div>
                      </div>

                      {/* Rewards */}
                      {(achievement.xp_reward > 0 || achievement.jestcoin_reward > 0) && (
                        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-borderSubtle">
                          {achievement.xp_reward > 0 && (
                            <span className="flex items-center gap-1 text-sm text-purple-400">
                              <Zap className="w-4 h-4" />
                              +{achievement.xp_reward} XP
                            </span>
                          )}
                          {achievement.jestcoin_reward > 0 && (
                            <span className="flex items-center gap-1 text-sm text-amber-400">
                              <Coins className="w-4 h-4" />
                              +{achievement.jestcoin_reward} JC
                            </span>
                          )}
                        </div>
                      )}
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingAchievement ? 'Editar Conquista' : 'Nova Conquista'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <Label>Ícone</Label>
                  <Input
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="text-center text-2xl"
                    placeholder="🏆"
                  />
                </div>
                <div className="col-span-3">
                  <Label>Nome</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Nome da conquista"
                  />
                </div>
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Como desbloquear esta conquista..."
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(v) => setFormData({ ...formData, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Raridade</Label>
                  <Select
                    value={formData.rarity}
                    onValueChange={(v) => setFormData({ ...formData, rarity: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {rarityOptions.map(r => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo de Requisito</Label>
                  <Select
                    value={formData.requirement_type}
                    onValueChange={(v) => setFormData({ ...formData, requirement_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {requirementTypes.map(r => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Valor Necessário</Label>
                  <Input
                    type="number"
                    value={formData.requirement_value}
                    onChange={(e) => setFormData({ ...formData, requirement_value: parseInt(e.target.value) || 0 })}
                    min="1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Recompensa XP</Label>
                  <Input
                    type="number"
                    value={formData.xp_reward}
                    onChange={(e) => setFormData({ ...formData, xp_reward: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
                <div>
                  <Label>Recompensa JestCoin</Label>
                  <Input
                    type="number"
                    value={formData.jestcoin_reward}
                    onChange={(e) => setFormData({ ...formData, jestcoin_reward: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                  />
                  <Label>Ativa</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_secret}
                    onCheckedChange={(v) => setFormData({ ...formData, is_secret: v })}
                  />
                  <Label>Secreta</Label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <JButton
                  variant="secondary"
                  className="flex-1"
                  onClick={handleCloseModal}
                >
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingAchievement ? 'Salvar' : 'Criar'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}