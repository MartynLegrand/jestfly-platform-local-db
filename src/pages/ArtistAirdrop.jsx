import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Gift, Plus, Edit2, Trash2, Users, Clock, Sparkles,
  Coins, Zap, Lock, Star, Eye, TrendingUp, Settings
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from "moment";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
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

const emptyCampaign = {
  title: '',
  description: '',
  reward_type: 'jestcoin',
  reward_amount: 50,
  status: 'draft',
  max_claims: 100,
  start_date: '',
  end_date: '',
  requirements: {
    must_follow: false,
    min_jestcoin: 0,
    must_own_nft: false,
    min_level: 0,
  },
  visibility: 'public',
  is_featured: false,
  campaign_type: 'first_come',
};

export default function ArtistAirdrop() {
  const [user, setUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyCampaign);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar perfil
  const { data: profile } = useQuery({
    queryKey: ['artist-profile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: user.email });
      return profiles[0];
    },
    enabled: !!user?.email,
  });

  // Buscar campanhas do artista
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['artist-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.list('-created_date'),
  });

  // Create campaign
  const createMutation = useMutation({
    mutationFn: async (data) => {
      return base44.entities.AirdropCampaign.create({
        ...data,
        artist_id: user.email,
        artist_name: profile?.display_name || user.full_name,
        artist_avatar: profile?.avatar_url,
        claimed_count: 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-airdrops']);
      toast.success('Campanha criada!');
      handleCloseModal();
    },
    onError: (err) => toast.error(err.message),
  });

  // Update campaign
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.AirdropCampaign.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-airdrops']);
      toast.success('Campanha atualizada!');
      handleCloseModal();
    },
  });

  // Delete campaign
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.AirdropCampaign.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-airdrops']);
      toast.success('Campanha deletada');
    },
  });

  const handleOpenModal = (campaign = null) => {
    if (campaign) {
      setEditing(campaign);
      setFormData(campaign);
    } else {
      setEditing(null);
      setFormData(emptyCampaign);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditing(null);
    setFormData(emptyCampaign);
  };

  const handleSubmit = () => {
    if (!formData.title || !formData.reward_type) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id) => {
    if (confirm('Deletar esta campanha?')) {
      deleteMutation.mutate(id);
    }
  };

  // Stats
  const stats = {
    total: campaigns.length,
    active: campaigns.filter(c => c.status === 'active').length,
    totalClaims: campaigns.reduce((sum, c) => sum + (c.claimed_count || 0), 0),
    totalDistributed: campaigns.reduce((sum, c) => 
      sum + (c.reward_type === 'jestcoin' ? (c.claimed_count || 0) * (c.reward_amount || 0) : 0), 0
    ),
  };

  return (
    <PageShell
      title="Gerenciar Airdrops"
      subtitle="Crie campanhas de airdrop para sua fanbase"
      actions={
        <JButton onClick={() => handleOpenModal()} glow>
          <Plus className="w-4 h-4 mr-2" />
          Nova Campanha
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Gift}
          title="Sistema de Airdrops"
          subtitle="Recompense seus fãs com JestCoins, NFTs e XP"
          gradient="from-emerald-500/20 via-teal-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center">
            <Gift className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
            <p className="text-xs text-textSecondary">Total Campanhas</p>
          </GlassCard>
          <GlassCard className="text-center">
            <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.active}</p>
            <p className="text-xs text-textSecondary">Ativas</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Users className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalClaims}</p>
            <p className="text-xs text-textSecondary">Claims Totais</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats.totalDistributed.toLocaleString()}
            </p>
            <p className="text-xs text-textSecondary">JC Distribuídos</p>
          </GlassCard>
        </div>

        {/* Campaigns */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1,2].map(i => (
              <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <GlassCard className="text-center py-12">
            <Gift className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhuma campanha ainda
            </h3>
            <p className="text-textSecondary mb-4">
              Crie sua primeira campanha de airdrop
            </p>
            <JButton onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Criar Campanha
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {campaigns.map((campaign, idx) => {
              const progress = (campaign.claimed_count / campaign.max_claims) * 100;
              const isActive = campaign.status === 'active';
              const isEnded = campaign.status === 'ended';
              const daysLeft = campaign.end_date 
                ? Math.max(0, Math.ceil((new Date(campaign.end_date) - new Date()) / (1000 * 60 * 60 * 24)))
                : null;

              return (
                <motion.div
                  key={campaign.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <GlassCard hover className="relative overflow-hidden">
                    {/* Status indicator */}
                    <div className="absolute top-0 right-0">
                      {campaign.is_featured && (
                        <Star className="w-5 h-5 text-amber-400 fill-amber-400 m-3" />
                      )}
                    </div>

                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-textPrimary mb-1">{campaign.title}</h3>
                        <div className="flex items-center gap-2">
                          <JBadge
                            variant={isActive ? 'success' : isEnded ? 'secondary' : 'warning'}
                            size="sm"
                          >
                            {campaign.status}
                          </JBadge>
                          {campaign.reward_type === 'nft' ? (
                            <JBadge variant="info" size="sm">
                              <Sparkles className="w-3 h-3 mr-1" />
                              NFT
                            </JBadge>
                          ) : campaign.reward_type === 'xp' ? (
                            <JBadge variant="secondary" size="sm">
                              <Zap className="w-3 h-3 mr-1" />
                              {campaign.reward_amount} XP
                            </JBadge>
                          ) : (
                            <JBadge variant="warning" size="sm">
                              <Coins className="w-3 h-3 mr-1" />
                              {campaign.reward_amount} JC
                            </JBadge>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-textSecondary mb-4 line-clamp-2">
                      {campaign.description}
                    </p>

                    {/* Progress */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-textSecondary">
                          {campaign.claimed_count}/{campaign.max_claims} resgatados
                        </span>
                        {daysLeft !== null && daysLeft > 0 && (
                          <span className="text-blue-400">{daysLeft}d restantes</span>
                        )}
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>

                    {/* Requirements */}
                    {Object.values(campaign.requirements || {}).some(Boolean) && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {campaign.requirements.must_follow && (
                          <JBadge variant="outline" size="sm">Seguir</JBadge>
                        )}
                        {campaign.requirements.must_own_nft && (
                          <JBadge variant="outline" size="sm">NFT Holder</JBadge>
                        )}
                        {campaign.requirements.min_level > 0 && (
                          <JBadge variant="outline" size="sm">Nível {campaign.requirements.min_level}</JBadge>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <JButton
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleOpenModal(campaign)}
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Editar
                      </JButton>
                      <JButton
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(campaign.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </JButton>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Create/Edit Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editing ? 'Editar Campanha' : 'Nova Campanha de Airdrop'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Basic Info */}
              <div>
                <Label>Título</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Nome da campanha"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva a campanha..."
                  rows={2}
                />
              </div>

              {/* Reward Config */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Tipo de Reward</Label>
                  <Select
                    value={formData.reward_type}
                    onValueChange={(v) => setFormData({ ...formData, reward_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jestcoin">JestCoin</SelectItem>
                      <SelectItem value="nft">NFT</SelectItem>
                      <SelectItem value="xp">XP</SelectItem>
                      <SelectItem value="badge">Badge</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    value={formData.reward_amount}
                    onChange={(e) => setFormData({ ...formData, reward_amount: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label>Máx. Claims</Label>
                  <Input
                    type="number"
                    value={formData.max_claims}
                    onChange={(e) => setFormData({ ...formData, max_claims: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data Início</Label>
                  <Input
                    type="datetime-local"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Data Fim</Label>
                  <Input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>

              {/* Requirements */}
              <div>
                <Label className="mb-3 block">Requisitos</Label>
                <div className="space-y-3 p-4 rounded-lg bg-surfaceAlt">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-textSecondary" />
                      <span className="text-sm">Precisa seguir</span>
                    </div>
                    <Switch
                      checked={formData.requirements?.must_follow || false}
                      onCheckedChange={(v) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, must_follow: v } 
                      })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-textSecondary" />
                      <span className="text-sm">Possuir NFT</span>
                    </div>
                    <Switch
                      checked={formData.requirements?.must_own_nft || false}
                      onCheckedChange={(v) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, must_own_nft: v } 
                      })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-textSecondary" />
                      <span className="text-sm">Saldo mínimo JC</span>
                    </div>
                    <Input
                      type="number"
                      value={formData.requirements?.min_jestcoin || 0}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, min_jestcoin: parseInt(e.target.value) || 0 } 
                      })}
                      className="w-24"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-textSecondary" />
                      <span className="text-sm">Nível mínimo</span>
                    </div>
                    <Input
                      type="number"
                      value={formData.requirements?.min_level || 0}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        requirements: { ...formData.requirements, min_level: parseInt(e.target.value) || 0 } 
                      })}
                      className="w-24"
                    />
                  </div>
                </div>
              </div>

              {/* Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Visibilidade</Label>
                  <Select
                    value={formData.visibility}
                    onValueChange={(v) => setFormData({ ...formData, visibility: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Público</SelectItem>
                      <SelectItem value="followers">Seguidores</SelectItem>
                      <SelectItem value="holders">NFT Holders</SelectItem>
                      <SelectItem value="private">Privado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(v) => setFormData({ ...formData, status: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Rascunho</SelectItem>
                      <SelectItem value="active">Ativo</SelectItem>
                      <SelectItem value="paused">Pausado</SelectItem>
                      <SelectItem value="ended">Encerrado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_featured}
                  onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                />
                <Label>Destacar campanha</Label>
              </div>

              {/* Actions */}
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
                  {editing ? 'Salvar' : 'Criar Campanha'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}