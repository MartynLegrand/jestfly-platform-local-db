import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JTextarea from "@/components/ui/JTextarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Trophy, Edit, Trash2, Search, Star, Coins, Zap } from "lucide-react";
import { PageLoading } from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import { toast } from "sonner";

const RARITY_CONFIG = {
  common: { label: 'Comum', color: 'secondary' },
  uncommon: { label: 'Incomum', color: 'info' },
  rare: { label: 'Raro', color: 'default' },
  epic: { label: 'Épico', color: 'warning' },
  legendary: { label: 'Lendário', color: 'danger' },
};

const ICON_OPTIONS = [
  'Trophy', 'Star', 'Award', 'Medal', 'Crown', 'Target', 'Zap', 'Flame',
  'Heart', 'Users', 'Music', 'Coins', 'Gem', 'Rocket', 'Shield', 'Sparkles',
];

export default function AdminAchievementsPage() {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: 'Trophy',
    rarity: 'common',
    xp_reward: 0,
    jestcoin_reward: 0,
    requirement_type: 'manual',
    requirement_value: 1,
    is_active: true,
    is_secret: false,
  });

  const queryClient = useQueryClient();

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => base44.entities.Achievement.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Achievement.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['achievements']);
      setIsModalOpen(false);
      resetForm();
      toast.success('Achievement criado!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Achievement.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['achievements']);
      setIsModalOpen(false);
      resetForm();
      toast.success('Achievement atualizado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Achievement.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['achievements']);
      toast.success('Achievement excluído!');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      icon: 'Trophy',
      rarity: 'common',
      xp_reward: 0,
      jestcoin_reward: 0,
      requirement_type: 'manual',
      requirement_value: 1,
      is_active: true,
      is_secret: false,
    });
    setEditingAchievement(null);
  };

  const handleEdit = (achievement) => {
    setEditingAchievement(achievement);
    setFormData({
      name: achievement.name || '',
      description: achievement.description || '',
      icon: achievement.icon || 'Trophy',
      rarity: achievement.rarity || 'common',
      xp_reward: achievement.xp_reward || 0,
      jestcoin_reward: achievement.jestcoin_reward || 0,
      requirement_type: achievement.requirement_type || 'manual',
      requirement_value: achievement.requirement_value || 1,
      is_active: achievement.is_active !== false,
      is_secret: achievement.is_secret || false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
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

  const filteredAchievements = achievements.filter(a =>
    a.name?.toLowerCase().includes(search.toLowerCase()) ||
    a.description?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return <PageShell title="Achievements"><PageLoading /></PageShell>;
  }

  return (
    <PageShell
      title="Gerenciar Achievements"
      subtitle={`${achievements.length} conquistas cadastradas`}
      actions={
        <JButton onClick={() => { resetForm(); setIsModalOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Achievement
        </JButton>
      }
    >
      {/* Search */}
      <SectionBlock>
        <JInput
          placeholder="Buscar achievements..."
          icon={Search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </SectionBlock>

      {/* Achievements Grid */}
      {filteredAchievements.length === 0 ? (
        <EmptyState
          icon="default"
          title="Nenhum achievement"
          message="Crie seu primeiro achievement"
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAchievements.map((achievement) => (
            <GlassCard key={achievement.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${
                  achievement.rarity === 'legendary' ? 'from-amber-500/30 to-orange-500/30' :
                  achievement.rarity === 'epic' ? 'from-purple-500/30 to-pink-500/30' :
                  achievement.rarity === 'rare' ? 'from-blue-500/30 to-cyan-500/30' :
                  'from-gray-500/30 to-gray-600/30'
                }`}>
                  <Trophy className="w-6 h-6 text-textPrimary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-textPrimary truncate">{achievement.name}</h3>
                    {achievement.is_secret && (
                      <JBadge variant="outline" size="sm">🔒</JBadge>
                    )}
                  </div>
                  <p className="text-sm text-textSecondary line-clamp-2 mb-2">
                    {achievement.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <JBadge variant={RARITY_CONFIG[achievement.rarity]?.color || 'secondary'} size="sm">
                      {RARITY_CONFIG[achievement.rarity]?.label || achievement.rarity}
                    </JBadge>
                    {achievement.xp_reward > 0 && (
                      <JBadge variant="info" size="sm">
                        <Zap className="w-3 h-3 mr-1" />
                        {achievement.xp_reward} XP
                      </JBadge>
                    )}
                    {achievement.jestcoin_reward > 0 && (
                      <JBadge variant="warning" size="sm">
                        <Coins className="w-3 h-3 mr-1" />
                        {achievement.jestcoin_reward} JC
                      </JBadge>
                    )}
                    {!achievement.is_active && (
                      <JBadge variant="danger" size="sm">Inativo</JBadge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-borderSubtle">
                <JButton variant="ghost" size="sm" className="flex-1" onClick={() => handleEdit(achievement)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Editar
                </JButton>
                <JButton 
                  variant="danger" 
                  size="sm" 
                  onClick={() => {
                    if (confirm('Excluir este achievement?')) {
                      deleteMutation.mutate(achievement.id);
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </JButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-background border-borderSubtle max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingAchievement ? 'Editar Achievement' : 'Novo Achievement'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <JInput
              label="Nome"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <JTextarea
              label="Descrição"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-textSecondary mb-2">Ícone</label>
                <Select value={formData.icon} onValueChange={(v) => setFormData({ ...formData, icon: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ICON_OPTIONS.map(icon => (
                      <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-textSecondary mb-2">Raridade</label>
                <Select value={formData.rarity} onValueChange={(v) => setFormData({ ...formData, rarity: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(RARITY_CONFIG).map(([key, config]) => (
                      <SelectItem key={key} value={key}>{config.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <JInput
                type="number"
                label="XP Reward"
                value={formData.xp_reward}
                onChange={(e) => setFormData({ ...formData, xp_reward: parseInt(e.target.value) || 0 })}
              />
              <JInput
                type="number"
                label="JC Reward"
                value={formData.jestcoin_reward}
                onChange={(e) => setFormData({ ...formData, jestcoin_reward: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-textSecondary mb-2">Tipo de Requisito</label>
                <Select value={formData.requirement_type} onValueChange={(v) => setFormData({ ...formData, requirement_type: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="level">Nível</SelectItem>
                    <SelectItem value="posts">Posts</SelectItem>
                    <SelectItem value="nfts">NFTs</SelectItem>
                    <SelectItem value="referrals">Indicações</SelectItem>
                    <SelectItem value="transactions">Transações</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <JInput
                type="number"
                label="Valor Necessário"
                value={formData.requirement_value}
                onChange={(e) => setFormData({ ...formData, requirement_value: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                />
                <span className="text-sm text-textSecondary">Ativo</span>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_secret}
                  onCheckedChange={(v) => setFormData({ ...formData, is_secret: v })}
                />
                <span className="text-sm text-textSecondary">Secreto</span>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-4">
              <JButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                Cancelar
              </JButton>
              <JButton type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingAchievement ? 'Salvar' : 'Criar'}
              </JButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}