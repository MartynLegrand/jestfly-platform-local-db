import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Edit, Trash2, Trophy, Star, Users, Coins, Crown,
  TrendingUp, Disc3, Target, Flame, Save, X
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JTextarea from "@/components/ui/JTextarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { value: 'progression', label: 'Progressão' },
  { value: 'community', label: 'Comunidade' },
  { value: 'collector', label: 'Colecionador' },
  { value: 'creator', label: 'Criador' },
  { value: 'special', label: 'Especial' },
];

const TIERS = [
  { value: 'bronze', label: 'Bronze' },
  { value: 'silver', label: 'Prata' },
  { value: 'gold', label: 'Ouro' },
  { value: 'platinum', label: 'Platina' },
  { value: 'diamond', label: 'Diamante' },
];

const REQUIREMENT_TYPES = [
  { value: 'level', label: 'Nível' },
  { value: 'xp', label: 'XP Total' },
  { value: 'posts', label: 'Posts' },
  { value: 'likes', label: 'Likes Dados' },
  { value: 'comments', label: 'Comentários' },
  { value: 'streak', label: 'Streak (dias)' },
  { value: 'missions', label: 'Missões Completas' },
  { value: 'nfts_owned', label: 'NFTs Possuídos' },
  { value: 'jestcoin', label: 'JestCoin' },
  { value: 'followers', label: 'Seguidores' },
  { value: 'manual', label: 'Manual' },
];

const ICONS = ['trophy', 'star', 'users', 'coins', 'flame', 'target', 'crown', 'zap', 'heart', 'message', 'disc'];

const DEFAULT_ACHIEVEMENT = {
  code: '',
  name: '',
  description: '',
  category: 'progression',
  tier: 'bronze',
  icon: 'trophy',
  requirement_type: 'level',
  requirement_value: 1,
  xp_reward: 50,
  jestcoin_reward: 0,
  is_secret: false,
  is_active: true,
  order: 0
};

export default function AdminAchievements() {
  const [showDialog, setShowDialog] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_ACHIEVEMENT);
  const queryClient = useQueryClient();

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['admin-achievements'],
    queryFn: () => base44.entities.Achievement.list('order', 100),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.Achievement.create(data);
      await AuditService.logEntityCreate('Achievement', result.id, data);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      handleClose();
      toast.success('Conquista criada');
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      await base44.entities.Achievement.update(id, data);
      await AuditService.logEntityUpdate('Achievement', id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      handleClose();
      toast.success('Conquista atualizada');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.Achievement.delete(id);
      await AuditService.logEntityDelete('Achievement', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-achievements']);
      toast.success('Conquista removida');
    }
  });

  const handleEdit = (achievement) => {
    setEditingAchievement(achievement);
    setFormData(achievement);
    setShowDialog(true);
  };

  const handleClose = () => {
    setShowDialog(false);
    setEditingAchievement(null);
    setFormData(DEFAULT_ACHIEVEMENT);
  };

  const handleSubmit = () => {
    if (!formData.code || !formData.name) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    if (editingAchievement) {
      updateMutation.mutate({ id: editingAchievement.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getTierColor = (tier) => {
    const colors = {
      bronze: 'text-amber-600',
      silver: 'text-slate-400',
      gold: 'text-yellow-500',
      platinum: 'text-cyan-400',
      diamond: 'text-purple-400'
    };
    return colors[tier] || 'text-textSecondary';
  };

  return (
    <PageShell
      title="Gerenciar Conquistas"
      subtitle="Configure badges e recompensas"
      actions={
        <JButton onClick={() => setShowDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Conquista
        </JButton>
      }
    >
      <JCard className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-borderSubtle">
              <TableHead className="text-textSecondary">Conquista</TableHead>
              <TableHead className="text-textSecondary">Categoria</TableHead>
              <TableHead className="text-textSecondary">Tier</TableHead>
              <TableHead className="text-textSecondary">Requisito</TableHead>
              <TableHead className="text-textSecondary">Recompensas</TableHead>
              <TableHead className="text-textSecondary">Status</TableHead>
              <TableHead className="text-textSecondary w-24">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {achievements.map((achievement) => (
              <TableRow key={achievement.id} className="border-borderSubtle">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Trophy className={cn("h-5 w-5", getTierColor(achievement.tier))} />
                    <div>
                      <p className="font-medium text-textPrimary">{achievement.name}</p>
                      <p className="text-xs text-textSecondary">{achievement.code}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-textSecondary capitalize">{achievement.category}</TableCell>
                <TableCell className={cn("capitalize font-medium", getTierColor(achievement.tier))}>
                  {achievement.tier}
                </TableCell>
                <TableCell className="text-textSecondary">
                  {achievement.requirement_type}: {achievement.requirement_value}
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    {achievement.xp_reward > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                        +{achievement.xp_reward} XP
                      </span>
                    )}
                    {achievement.jestcoin_reward > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-400">
                        +{achievement.jestcoin_reward} JC
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded",
                    achievement.is_active 
                      ? "bg-emerald-500/10 text-emerald-400" 
                      : "bg-surface text-textSecondary"
                  )}>
                    {achievement.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => handleEdit(achievement)}
                      className="p-1.5 rounded hover:bg-surface text-textSecondary hover:text-primary"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => deleteMutation.mutate(achievement.id)}
                      className="p-1.5 rounded hover:bg-red-500/10 text-textSecondary hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </JCard>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={handleClose}>
        <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">
              {editingAchievement ? 'Editar Conquista' : 'Nova Conquista'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <JInput
                label="Código"
                placeholder="primeiro_post"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
              <JInput
                label="Nome"
                placeholder="Primeiro Post"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <JTextarea
              label="Descrição"
              placeholder="Faça seu primeiro post na comunidade"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Categoria</label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Tier</label>
                <Select value={formData.tier} onValueChange={(v) => setFormData({ ...formData, tier: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIERS.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Ícone</label>
                <Select value={formData.icon} onValueChange={(v) => setFormData({ ...formData, icon: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ICONS.map(i => (
                      <SelectItem key={i} value={i}>{i}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Tipo de Requisito</label>
                <Select value={formData.requirement_type} onValueChange={(v) => setFormData({ ...formData, requirement_type: v })}>
                  <SelectTrigger className="bg-surface border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REQUIREMENT_TYPES.map(r => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <JInput
                label="Valor Necessário"
                type="number"
                value={formData.requirement_value}
                onChange={(e) => setFormData({ ...formData, requirement_value: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <JInput
                label="Recompensa XP"
                type="number"
                value={formData.xp_reward}
                onChange={(e) => setFormData({ ...formData, xp_reward: parseInt(e.target.value) || 0 })}
              />
              <JInput
                label="Recompensa JC"
                type="number"
                value={formData.jestcoin_reward}
                onChange={(e) => setFormData({ ...formData, jestcoin_reward: parseInt(e.target.value) || 0 })}
              />
              <JInput
                label="Ordem"
                type="number"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch 
                  checked={formData.is_active}
                  onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                />
                <span className="text-sm text-textSecondary">Ativo</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch 
                  checked={formData.is_secret}
                  onCheckedChange={(v) => setFormData({ ...formData, is_secret: v })}
                />
                <span className="text-sm text-textSecondary">Secreto</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <JButton variant="ghost" onClick={handleClose}>Cancelar</JButton>
              <JButton onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {editingAchievement ? 'Salvar' : 'Criar'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}