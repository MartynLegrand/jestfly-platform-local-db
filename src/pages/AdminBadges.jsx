import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Award, Plus, Edit, Trash2, Save, Search, Star, 
  Sparkles, Users, ShoppingBag, Layers, MessageCircle, Zap
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const CATEGORY_CONFIG = {
  planner: { icon: Layers, label: 'Planner', color: 'text-blue-400' },
  nft: { icon: Sparkles, label: 'NFT', color: 'text-purple-400' },
  store: { icon: ShoppingBag, label: 'Store', color: 'text-green-400' },
  community: { icon: Users, label: 'Community', color: 'text-pink-400' },
  engagement: { icon: MessageCircle, label: 'Engagement', color: 'text-amber-400' },
  special: { icon: Star, label: 'Special', color: 'text-yellow-400' },
};

const RARITY_CONFIG = {
  common: { color: 'bg-gray-500/20 text-gray-400', label: 'Common' },
  uncommon: { color: 'bg-green-500/20 text-green-400', label: 'Uncommon' },
  rare: { color: 'bg-blue-500/20 text-blue-400', label: 'Rare' },
  epic: { color: 'bg-purple-500/20 text-purple-400', label: 'Epic' },
  legendary: { color: 'bg-amber-500/20 text-amber-400', label: 'Legendary' },
};

const REQUIREMENT_TYPES = [
  { value: 'manual', label: 'Manual' },
  { value: 'flow_count', label: 'Flows criados' },
  { value: 'flow_complexity', label: 'Complexidade de flow' },
  { value: 'nft_created', label: 'NFTs criados' },
  { value: 'nft_rarity', label: 'NFT rarity' },
  { value: 'store_sales', label: 'Vendas na loja' },
  { value: 'jestcoin_earned', label: 'JestCoin ganho' },
  { value: 'posts_created', label: 'Posts criados' },
  { value: 'days_active', label: 'Dias ativos' },
];

const DEFAULT_BADGE = {
  name: '',
  description: '',
  icon: '🏆',
  image_url: '',
  category: 'engagement',
  rarity: 'common',
  requirement_type: 'manual',
  requirement_value: 1,
  jestcoin_reward: 0,
  is_active: true,
};

export default function AdminBadges() {
  const [showModal, setShowModal] = useState(false);
  const [editingBadge, setEditingBadge] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_BADGE);
  const [search, setSearch] = useState('');
  const [assignModal, setAssignModal] = useState(null);
  const [assignEmail, setAssignEmail] = useState('');

  const queryClient = useQueryClient();

  // Fetch badges
  const { data: badges = [], isLoading } = useQuery({
    queryKey: ['admin-badges'],
    queryFn: () => base44.entities.Badge.list('category'),
  });

  // Fetch user badges for stats
  const { data: userBadges = [] } = useQuery({
    queryKey: ['admin-user-badges'],
    queryFn: () => base44.entities.UserBadge.list('-earned_at', 100),
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Badge.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-badges'] });
      handleClose();
      toast.success('Badge criado!');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Badge.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-badges'] });
      handleClose();
      toast.success('Badge atualizado!');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Badge.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-badges'] });
      toast.success('Badge removido!');
    },
  });

  // Assign badge mutation
  const assignMutation = useMutation({
    mutationFn: async ({ badge, email }) => {
      // Check if user exists
      const profiles = await base44.entities.Profile.filter({ created_by: email });
      if (!profiles.length) throw new Error('Usuário não encontrado');

      // Check if already has badge
      const existing = await base44.entities.UserBadge.filter({ 
        user_id: email, 
        badge_id: badge.id 
      });
      if (existing.length) throw new Error('Usuário já possui este badge');

      // Create user badge
      await base44.entities.UserBadge.create({
        user_id: email,
        badge_id: badge.id,
        badge_name: badge.name,
        badge_icon: badge.icon,
        badge_rarity: badge.rarity,
        earned_at: new Date().toISOString(),
      });

      // Grant reward if any
      if (badge.jestcoin_reward > 0) {
        await base44.entities.Profile.update(profiles[0].id, {
          jestcoin_balance: (profiles[0].jestcoin_balance || 0) + badge.jestcoin_reward,
        });
      }

      // Create notification
      await base44.entities.Notification.create({
        user_id: email,
        type: 'achievement',
        title: 'Novo Badge!',
        message: `Você ganhou o badge "${badge.name}"!`,
        icon: 'Award',
        color: 'purple',
      });

      return badge;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-badges'] });
      setAssignModal(null);
      setAssignEmail('');
      toast.success('Badge atribuído!');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Filter badges
  const filteredBadges = badges.filter(b => 
    !search || b.name?.toLowerCase().includes(search.toLowerCase())
  );

  const handleEdit = (badge) => {
    setEditingBadge(badge);
    setFormData(badge);
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setEditingBadge(null);
    setFormData(DEFAULT_BADGE);
  };

  const handleSubmit = () => {
    if (!formData.name) {
      toast.error('Nome é obrigatório');
      return;
    }

    if (editingBadge) {
      updateMutation.mutate({ id: editingBadge.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  // Stats
  const stats = {
    total: badges.length,
    active: badges.filter(b => b.is_active).length,
    assigned: userBadges.length,
    legendary: badges.filter(b => b.rarity === 'legendary').length,
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Award}
          title="Gerenciar Badges"
          subtitle="Crie e atribua badges para usuários"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <JButton onClick={() => setShowModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Novo Badge
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, color: 'text-purple-400' },
            { label: 'Ativos', value: stats.active, color: 'text-green-400' },
            { label: 'Atribuídos', value: stats.assigned, color: 'text-blue-400' },
            { label: 'Lendários', value: stats.legendary, color: 'text-amber-400' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center p-4">
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-2xl font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Search */}
        <GlassCard>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Buscar badges..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>
        </GlassCard>

        {/* Badges Table */}
        <GlassCard padding="none">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-gray-400">Badge</TableHead>
                <TableHead className="text-gray-400">Categoria</TableHead>
                <TableHead className="text-gray-400">Raridade</TableHead>
                <TableHead className="text-gray-400">Requisito</TableHead>
                <TableHead className="text-gray-400">Recompensa</TableHead>
                <TableHead className="text-gray-400 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : filteredBadges.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    Nenhum badge encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredBadges.map((badge) => {
                  const catConfig = CATEGORY_CONFIG[badge.category] || CATEGORY_CONFIG.engagement;
                  const rarityConfig = RARITY_CONFIG[badge.rarity] || RARITY_CONFIG.common;
                  const CatIcon = catConfig.icon;
                  const assignedCount = userBadges.filter(ub => ub.badge_id === badge.id).length;

                  return (
                    <TableRow key={badge.id} className="border-white/10">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-xl">
                            {badge.icon || '🏆'}
                          </div>
                          <div>
                            <p className="font-medium text-white">{badge.name}</p>
                            <p className="text-xs text-gray-500">{assignedCount} usuários</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <CatIcon className={cn("h-4 w-4", catConfig.color)} />
                          <span className="text-gray-400">{catConfig.label}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <JBadge className={rarityConfig.color}>
                          {rarityConfig.label}
                        </JBadge>
                      </TableCell>
                      <TableCell className="text-gray-400 text-sm">
                        {badge.requirement_type === 'manual' ? 'Manual' : 
                          `${badge.requirement_type}: ${badge.requirement_value}`}
                      </TableCell>
                      <TableCell>
                        {badge.jestcoin_reward > 0 ? (
                          <JBadge className="bg-amber-500/20 text-amber-400">
                            +{badge.jestcoin_reward} JC
                          </JBadge>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setAssignModal(badge)}
                            className="p-2 rounded-lg hover:bg-green-500/10 text-gray-400 hover:text-green-400 transition-colors"
                            title="Atribuir"
                          >
                            <Users className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(badge)}
                            className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => deleteMutation.mutate(badge.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </GlassCard>
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={handleClose}>
        <DialogContent className="bg-surface border-white/10 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">
              {editingBadge ? 'Editar Badge' : 'Novo Badge'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Ícone</Label>
                <Input
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="bg-white/5 border-white/10 text-center text-2xl"
                  placeholder="🏆"
                />
              </div>
              <div className="col-span-3 space-y-2">
                <Label>Nome *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-white/5 border-white/10"
                  placeholder="Nome do badge"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-white/5 border-white/10"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                      <SelectItem key={key} value={key}>{config.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Raridade</Label>
                <Select
                  value={formData.rarity}
                  onValueChange={(v) => setFormData({ ...formData, rarity: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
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
              <div className="space-y-2">
                <Label>Tipo de Requisito</Label>
                <Select
                  value={formData.requirement_type}
                  onValueChange={(v) => setFormData({ ...formData, requirement_type: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REQUIREMENT_TYPES.map((rt) => (
                      <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Valor Necessário</Label>
                <Input
                  type="number"
                  value={formData.requirement_value}
                  onChange={(e) => setFormData({ ...formData, requirement_value: parseInt(e.target.value) || 0 })}
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Recompensa JestCoin</Label>
              <Input
                type="number"
                value={formData.jestcoin_reward}
                onChange={(e) => setFormData({ ...formData, jestcoin_reward: parseInt(e.target.value) || 0 })}
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={formData.is_active}
                onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
              />
              <Label>Badge ativo</Label>
            </div>

            <div className="flex gap-3 pt-4">
              <JButton variant="secondary" onClick={handleClose} className="flex-1">
                Cancelar
              </JButton>
              <JButton 
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 gap-2"
              >
                <Save className="h-4 w-4" />
                {editingBadge ? 'Salvar' : 'Criar'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Assign Badge Modal */}
      <Dialog open={!!assignModal} onOpenChange={() => setAssignModal(null)}>
        <DialogContent className="bg-surface border-white/10 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-3">
              <span className="text-2xl">{assignModal?.icon}</span>
              Atribuir "{assignModal?.name}"
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Email do usuário</Label>
              <Input
                value={assignEmail}
                onChange={(e) => setAssignEmail(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="usuario@email.com"
              />
            </div>

            <div className="flex gap-3">
              <JButton 
                variant="secondary" 
                onClick={() => setAssignModal(null)} 
                className="flex-1"
              >
                Cancelar
              </JButton>
              <JButton 
                onClick={() => assignMutation.mutate({ badge: assignModal, email: assignEmail })}
                disabled={assignMutation.isPending || !assignEmail}
                className="flex-1 gap-2"
              >
                <Zap className="h-4 w-4" />
                Atribuir
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}